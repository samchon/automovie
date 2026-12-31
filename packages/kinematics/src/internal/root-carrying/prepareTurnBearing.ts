import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IMassReader } from "../mass-leading/IMassReader";
import { inertiaOf } from "../mass-leading/inertiaOf";
import { inertiaOfMasses } from "../mass-leading/inertiaOfMasses";
import type { massDuring } from "../mass-leading/massDuring";
import type { prepareMassReaders } from "../mass-leading/prepareMassReaders";
import { readMass } from "../mass-leading/readMass";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import { limitsOfLoad } from "../mass-movement/limitsOfLoad";
import { placeContactAt } from "../mass-movement/placeContactAt";
import { prepareContactMotions } from "../mass-movement/prepareContactMotions";
import type { BearsTurn } from "./BearsTurn";

/**
 * Prepare to tell whether contacts can turn a body faster at a second, beside the load that they bear then.
 *
 * It asks for the friction that the load and the turn need together, by `limitsOfLoad`. A second at which the load
 * alone needs too much says nothing about the turn, and neither does a contact that moves or a load that nobody knows.
 *
 * @param recordAt The common mass of the group, which knows its load.
 */
export function prepareTurnBearing(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  body: number,
  recordAt: ReturnType<typeof massDuring>,
  massOf: ReturnType<typeof prepareMassReaders>,
): BearsTurn {
  const known = new Map<string, ISpin | null>();
  /** The body as one stiff thing where the turn ends. It bends little within a windup. */
  const spinAt = (
    edge: number,
    side: AutoMovieCompilerSide,
    { bodies }: IAutoMovieResolvedMass,
  ): ISpin | null => {
    const key = `${Object.is(edge, -0) ? "-0" : edge}/${side}/${bodies.join(",")}`;
    let spin: ISpin | null | undefined = known.get(key);
    if (spin === undefined) {
      const there: ReturnType<IMassReader<IMassReader.ITurned>> = (massOf.turned ?? massOf)(bodies)(
        edge,
        side,
      );
      if (there.success) {
        const poseBodies = there.value.pose.bodies;
        const own = poseBodies.find((one) => one.body === body);
        if (own !== undefined) {
          const aligned: boolean =
            poseBodies.length === bodies.length &&
            there.value.masses.length === bodies.length &&
            poseBodies.every((one, index) => one.body === bodies[index]);
          if (aligned) {
            spin = {
              rotation: own.root.rotation,
              inertia: inertiaOfMasses(there.value.masses, poseBodies, body),
            };
          } else {
            const inertia: ReturnType<typeof inertiaOf> = inertiaOf(
              passes,
              staging,
              there.value.pose,
              body,
            );
            spin = inertia.success
              ? { rotation: own.root.rotation, inertia: inertia.value }
              : null;
          }
        } else {
          spin = null;
        }
      } else {
        spin = null;
      }
      known.set(key, spin);
    }
    return spin;
  };
  let bind: ReturnType<typeof prepareContactMotions> | undefined;
  let unavailable = false;
  const bears: BearsTurn = ({ contacts }, second, { edge, sign }, change) => {
    const side: AutoMovieCompilerSide = sign > 0 ? "right" : "left";
    const record: IAutoMovieResolvedMass | null = recordAt(second, side);
    if (!record?.load || contacts.some(({ moves }) => moves !== null))
      return true;
    const spin: ISpin | null = spinAt(edge, side, record);
    if (spin === null) return true;
    const read = (curve: IAutoMovieStagedCurve): IAutoMovieVector3 => {
      const values: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        side,
        values,
        new Float64Array(3),
      );
      return { x: values[0]!, y: values[1]!, z: values[2]! };
    };
    const [force, moment, { value: centre }] = [
      read(record.load.force),
      read(record.load.moment),
      readMass(record, second, side),
    ];
    // Even on a fixed base the pad can tip onto an edge or a single corner.
    unavailable = false;
    const bearing = contacts.map((contact: IMovingContact) => {
      if (!contact.patches) return placeContactAt(contact, second, side);
      bind ??= prepareContactMotions(() => { unavailable = true; });
      return placeContactAt(bind(contact), second, side);
    }).filter((contact) => contact !== null);
    if (unavailable || !bearing.length) return true;
    const isBorne = (more: IAutoMovieVector3): boolean =>
      limitsOfLoad(
        { force, moment: AutoMovieGeometryVector3.add(moment, more) },
        centre,
        bearing,
        { body: "", part: "" },
      ).length === 0;
    return isBorne(momentOf(spin, change)) || !isBorne({ x: 0, y: 0, z: 0 });
  };

  return Object.assign(bears, { knots });

  function knots(edge: number, sign: 1 | -1, length: number): ReadonlySet<number> {
    const found = new Set<number>();
    const side = sign < 0 ? "left" : "right";
    const far = edge + sign * length;
    let at = edge;
    while (sign * (far - at) > 0) {
      const record = recordAt(at, side);
      if (!record?.load) break;
      const next = sign < 0 ? record.interval.start : record.interval.end;
      if (sign * (next - at) <= 0) break;
      const start = Math.max(record.interval.start, Math.min(edge, far));
      const end = Math.min(record.interval.end, Math.max(edge, far));
      for (const { times } of [record.load.force, record.load.moment]) {
        let lo = 0;
        let hi = times.length;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (times[mid]! <= start) lo = mid + 1;
          else hi = mid;
        }
        for (let i = lo; i < times.length && times[i]! < end; ++i) found.add(times[i]!);
      }
      if (sign * (far - next) > 0) found.add(next);
      at = next;
    }
    return found;
  }
}

/** The moment that turns a stiff thing faster, newton metres in the world, by degrees per second squared. */
function momentOf(
  { rotation, inertia }: ISpin,
  change: IAutoMovieVector3,
): IAutoMovieVector3 {
  const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(rotation),
    AutoMovieGeometryVector3.scale(change, AutoMovieGeometryMath.radians(1)),
  );
  const [xx, yy, zz, yz, zx, xy] = inertia as unknown as readonly [number, number, number, number, number, number];
  return AutoMovieGeometryQuaternion.rotateVector(rotation, {
    x: xx * x + xy * y + zx * z,
    y: xy * x + yy * y + yz * z,
    z: zx * x + yz * y + zz * z,
  });
}

/** How a body resists a turn. */
interface ISpin {
  readonly rotation: IAutoMovieQuaternion;

  /** xx, yy, zz, yz, zx, xy in the axes of the root, kg m squared. */
  readonly inertia: Float64Array;
}
