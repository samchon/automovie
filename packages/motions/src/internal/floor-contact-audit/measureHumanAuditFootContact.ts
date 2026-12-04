import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditContact,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { prepareHumanAuditFloors } from "./prepareHumanAuditFloors";
import { prepareHumanAuditFootFloor } from "./prepareHumanAuditFootFloor";
import { prepareHumanAuditWindowHold } from "./prepareHumanAuditWindowHold";
import { readHumanAuditContactWindows } from "./readHumanAuditContactWindows";
import { readHumanAuditFloorClearance } from "./readHumanAuditFloorClearance";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import { prepareHumanAuditHeldSole } from "./prepareHumanAuditHeldSole";
import type { IHumanAuditHeldSole } from "./IHumanAuditHeldSole";
import { HUMAN_AUDIT_PLANT_SPEED } from "./HUMAN_AUDIT_PLANT_SPEED";

/** Read inferred contacts and declared plants across the displayed frames. */
export function measureHumanAuditFootContact(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  rate: number = 24,
): IAutoMovieMotionHumanAuditContact.IResult {
  function none(): IAutoMovieMotionHumanAuditMeasure {
    return {
      value: 0,
      time: 0,
      where: "none",
    };
  }
  const out: IAutoMovieMotionHumanAuditContact.IResult = {
    skate: none(),
    share: 0,
    loose: none(),
    afloat: none(),
  };
  const times: number[] = readHumanAuditSampleTimes(
    0,
    motion.end,
    rate,
  );
  const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
    readHumanAuditContactWindows(motion, subject);
  const skated: boolean[] = times.map((): boolean => false);
  const bonesAt: (t: number) => IAutoMovieResolvedBones =
    motion.bones(subject);
  const person: (t: number) => HumanAuditFloor | null =
    prepareHumanAuditFloors(motion, subject, windows);
  for (const side of ["left", "right"] as const) {
    const part: MeasurePart = side === "left" ? "leftFoot" : "rightFoot";
    // Each foot is read against the floor under it, so a foot on one
    // tread is not read against the other foot's.
    const under: (t: number, floor: HumanAuditFloor | null) => HumanAuditFloor | null =
      prepareHumanAuditFootFloor(motion, side, windows);
    const floors: (HumanAuditFloor | null)[] = times.map(
      (t: number): HumanAuditFloor | null => under(t, person(t)),
    );
    const declared: IAutoMovieMotionHumanAuditMotion.IWindow[] =
      windows.filter(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
          w.contact.part === part,
      );
    const plants: IPlant[] = declared
      .filter(
        ({ contact }): boolean =>
          contact.kind === "plant" ||
          (contact.kind === "pivot" && contact.support.kind === "ground" && contact.support.frame !== undefined),
      )
      .map(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): IPlant => {
          const { support, kind, socket } = w.contact;
          const local: Local = prepareLocal(motion, support);
          const framed: boolean = support.kind === "ground" && support.frame !== undefined;
          return {
            holds: prepareHumanAuditWindowHold(motion, w),
            support,
            local,
            where: `${w.action} ${part}`,
            slip: kind === "plant",
            // An unnamed contact uses the lowest socket relative to the plane.
            held: prepareHumanAuditHeldSole(
              body, side, socket,
              framed ? (point): number => local(0, point).y : undefined,
            ),
          };
        },
      );
    // The support a foot is carried by at an instant: the one its bearing
    // window declares there, else the one its last bearing window ended
    // on, so a foot that rides a tread or a deck between its windows is
    // read on that support, never against a floor it is level with.
    const carried: (t: number) => Local = prepareCarried(
      motion,
      declared.filter(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
          w.contact.kind !== "grip" && w.contact.kind !== "strike",
      ),
    );
    let before: IAutoMovieMotionHumanFoot.ISocket[] | null = null;
    let previous: IAutoMovieResolvedBones | null = null;
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    for (let i: number = 0; i < times.length; i++) {
      const t: number = times[i]!;
      const bones: IAutoMovieResolvedBones = bonesAt(t);
      const sole: IAutoMovieMotionHumanFoot.ISocket[] = sockets(bones);
      const last: number = i === 0 ? 0 : times[i - 1]!;
      const span: number = before === null ? 0 : t - last;
      if (before !== null && span > 1e-9) {
        // A step read for a skate lies wholly outside every window on the
        // foot: one a window's end or start falls inside is partly
        // declared, wherever the window falls between two instants.
        const floor: HumanAuditFloor | null = floors[i]!;
        const was: HumanAuditFloor | null = floors[i - 1]!;
        if (
          floor !== null &&
          was !== null &&
          !declared.some(
            (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
              w.start < t && last < w.end,
          )
        )
          for (let s: number = 0; s < sole.length; ++s) {
            const socket: IAutoMovieMotionHumanFoot.ISocket = sole[s]!;
            if (
              readHumanAuditFloorClearance(floor, socket.point) > HUMAN_FOOT_BEARING ||
              readHumanAuditFloorClearance(was, before[s]!.point) > HUMAN_FOOT_BEARING
            )
              continue;
            const local: Local = carried(last);
            const past: IAutoMovieVector3 = local(last, before[s]!.point);
            const here: IAutoMovieVector3 = local(t, socket.point);
            const v: number =
              Math.hypot(here.x - past.x, here.z - past.z) / span;
            if (v > HUMAN_AUDIT_PLANT_SPEED) skated[i] = true;
            if (worse(v, t, out.skate))
              out.skate = {
                value: v,
                time: t,
                where: `${part} ${socket.socket}`,
              };
          }
        for (const { holds, support, local, where, held, slip } of plants) {
          if (!holds(last) || !holds(t)) continue;
          const low: IHumanAuditHeldSole = held(bones);
          const framed: IAutoMovieVector3 | undefined =
            support.kind === "ground" && support.frame !== undefined
              ? local(t, low.point)
              : undefined;
          if (support.kind === "ground") {
            const above: number = framed?.y ?? (low.point.y - (support.height ?? 0));
            if (worse(above, t, out.afloat))
              out.afloat = { value: above, time: t, where };
          }
          if (!slip) continue;
          const prior: IHumanAuditHeldSole = held(
            previous!,
          );
          if (prior.key !== low.key) continue;
          const here: IAutoMovieVector3 = framed ?? local(t, low.point);
          const past: IAutoMovieVector3 = local(last, prior.point);
          const v: number =
            Math.hypot(here.x - past.x, here.z - past.z) / span;
          if (worse(v, t, out.loose))
            out.loose = { value: v, time: t, where };
        }
      }
      before = sole;
      previous = bones;
    }
  }
  out.share =
    times.length < 2
      ? 0
      : skated.filter((s: boolean): boolean => s).length /
        (times.length - 1);
  return out;
}

/** Break numerical ties by the earlier film second. */
const TIE: number = 1e-9;

type Local = (t: number, point: IAutoMovieVector3) => IAutoMovieVector3;

interface IPlant {
  /*
   * Whether it holds a film second.
   */
  holds: (t: number) => boolean;

  /*
   * What it bears on.
   */
  support: IAutoMovieMotionHumanContactWindow.ISupport;

  /*
   * A point in the support's frame.
   */
  local: Local;

  /*
   * The action and the foot, for the reading's name.
   */
  where: string;

  /** Whether the window forbids translation of its selected point. */
  slip: boolean;

  /*
   * The foot's contact on the displayed bones of an instant.
   */
  held: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanAuditHeldSole;
}

function prepareLocal(
  motion: IAutoMovieMotionHumanAuditMotion,
  support: IAutoMovieMotionHumanContactWindow.ISupport,
): Local {
  if (support.kind === "ground" && support.frame !== undefined) {
    const fromWorld: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.prepareLocalPoint(
        prepareHumanGroundFrame(support),
      );
    return (_: number, point: IAutoMovieVector3): IAutoMovieVector3 => fromWorld(
      point,
    );
  }
  if (support.kind === "ground" || motion.support === undefined)
    return (_: number, point: IAutoMovieVector3): IAutoMovieVector3 => point;
  const read: (t: number) => IAutoMovieRigidTransform =
    motion.support(support);
  return (t: number, point: IAutoMovieVector3): IAutoMovieVector3 => {
    const frame: IAutoMovieRigidTransform = read(t);
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(point, frame.position),
    );
  };
}

function prepareCarried(
  motion: IAutoMovieMotionHumanAuditMotion,
  carriers: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (t: number) => Local {
  const locals: readonly Local[] = carriers.map(
    (w: IAutoMovieMotionHumanAuditMotion.IWindow): Local =>
      prepareLocal(motion, w.contact.support),
  );
  const floor: Local = prepareLocal(motion, GROUND);
  return (t: number): Local => {
    let found: number = -1;
    for (let i: number = 0; i < carriers.length; ++i)
      if (
        carriers[i]!.start <= t &&
        (found === -1 || carriers[i]!.end >= carriers[found]!.end)
      )
        found = i;
    return found === -1 ? floor : locals[found]!;
  };
}

function worse(
  value: number,
  t: number,
  worst: IAutoMovieMotionHumanAuditMeasure,
): boolean {
  if (worst.where === "none") return value > worst.value;
  if (value > worst.value + TIE) return true;
  return (
    value >= worst.value - TIE &&
    t < worst.time
  );
}

type MeasurePart = "leftFoot" | "rightFoot";

const GROUND: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" };
