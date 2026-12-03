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
import { AutoMovieMotionHumanAuditGround } from "./AutoMovieMotionHumanAuditGround";
import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import type { HumanAuditFloor } from "./HumanAuditFloor";

/*
 * Whether the feet's contact with the floor, inferred from the displayed motion
 * itself, agrees with the contact the actions declare.
 *
 * The slip and lift readings of the ground audit look only inside declared
 * plant windows, so a foot that skates along the floor while no window is
 * declared on it goes unread. This reading infers contact the way gait analysis
 * does from kinematics alone: a sole socket (heel, ball or toe) is on the floor
 * while it is no higher than `HUMAN_FOOT_BEARING` above the floor under that foot
 * (`AutoMovieMotionHumanAuditMotion.feet`; where none is, in water or on a
 * saddle, no step is read for a skate), and a socket on the floor is at rest
 * while its horizontal speed is no more than SPEED. Each step between
 * two grid instants is then read twice, `skate` and `loose` in metres per
 * second and `afloat` in metres:
 *
 * - `skate`: outside every window declared on the foot, a socket on the floor at
 *   both ends of the step travels horizontally: a foot dragged or skated along
 *   the floor. `share` is the part of the film's steps in which some socket
 *   does so faster than `SPEED`.
 * - `loose` and `afloat`: inside a plant window, the point the window declares
 *   held (`IAutoMovieMotionHumanContactWindow.socket`), else the foot's lowest
 *   socket, must be the contact: `loose` is its horizontal speed in the frame
 *   of the window's support (`IAutoMovieMotionHumanAuditMotion.support`; a deck
 *   or a saddle carries a planted foot) while the same socket stays the lowest,
 *   and, on the ground, `afloat` its height off the floor.
 *
 * A window of any kind declared on a foot (a plant, a pivot, a strike) declares
 * its contact, so only steps wholly outside all of them are read for `skate`: a
 * step a window's edge falls inside, between two grid instants, is partly
 * declared and is not read.
 *
 * Each reading names its worst step. Two readings within `TIE` of each other
 * tie, and a tie names the reading first in a stated order: the earlier
 * second, then the left foot before the right, then the sole's socket order.
 * Two feet that slide alike are thus named the same way whatever the rounding
 * of their positions.
 */
export namespace AutoMovieMotionHumanAuditContact {
  /*
   * The horizontal speed under which a socket on the floor is at rest, metres
   * per second: the 50 mm/s marker speed threshold that detects foot contact in
   * barefoot walking (Ghoussayni, Stevens, Durham and Ewins 2004, Assessment
   * and validation of a simple automated method for the detection of gait
   * events and intervals, Gait and Posture 20(3):266-272).
   */
  export const SPEED: number = 0.05;

  /*
   * How close two readings are to tie, in the reading's own unit (metres per
   * second or metres): a nanometre per second or a nanometre, far below the
   * `SPEED` and `HUMAN_FOOT_BEARING` a reading is judged by and far above the rounding of
   * positions differenced over one grid step.
   */
  export const TIE: number = 1e-9;

  /*
   * Read one person's feet over a motion.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: The readings.
   * When the rate is not positive.
   */
  export function measure(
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
    const times: number[] = AutoMovieMotionHumanAuditMotion.grid(
      0,
      motion.end,
      rate,
    );
    const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
      AutoMovieMotionHumanAuditMotion.windows(motion, subject);
    const skated: boolean[] = times.map((): boolean => false);
    const bonesAt: (t: number) => IAutoMovieResolvedBones =
      motion.bones(subject);
    const person: (t: number) => HumanAuditFloor | null =
      AutoMovieMotionHumanAuditMotion.prepareFloors(motion, subject, windows);
    for (const side of ["left", "right"] as const) {
      const part: MeasurePart = side === "left" ? "leftFoot" : "rightFoot";
      // Each foot is read against the floor under it, so a foot on one
      // tread is not read against the other foot's.
      const under: (t: number, floor: HumanAuditFloor | null) => HumanAuditFloor | null =
        AutoMovieMotionHumanAuditMotion.prepareFeet(motion, side, windows);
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
              holds: AutoMovieMotionHumanAuditMotion.prepareHolds(motion, w),
              support,
              local,
              where: `${w.action} ${part}`,
              slip: kind === "plant",
              // An unnamed contact uses the lowest socket relative to the plane.
              held: AutoMovieMotionHumanAuditGround.prepareHeld(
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
                AutoMovieMotionHumanAuditMotion.above(floor, socket.point) > HUMAN_FOOT_BEARING ||
                AutoMovieMotionHumanAuditMotion.above(was, before[s]!.point) > HUMAN_FOOT_BEARING
              )
                continue;
              const local: Local = carried(last);
              const past: IAutoMovieVector3 = local(last, before[s]!.point);
              const here: IAutoMovieVector3 = local(t, socket.point);
              const v: number =
                Math.hypot(here.x - past.x, here.z - past.z) / span;
              if (v > SPEED) skated[i] = true;
              if (worse(v, t, out.skate))
                out.skate = {
                  value: v,
                  time: t,
                  where: `${part} ${socket.socket}`,
                };
            }
          for (const { holds, support, local, where, held, slip } of plants) {
            if (!holds(last) || !holds(t)) continue;
            const low: AutoMovieMotionHumanAuditGround.IHeld = held(bones);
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
            const prior: AutoMovieMotionHumanAuditGround.IHeld = held(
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
}

/*
 * A world point in a support's frame at a film second.
 */
type Local = (t: number, point: IAutoMovieVector3) => IAutoMovieVector3;

/*
 * A plant window of a foot as the steps inside it are read.
 */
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
  ) => AutoMovieMotionHumanAuditGround.IHeld;
}

/*
 * A point in a support's frame: the world point itself on the ground or on a
 * motion that moves no support.
 */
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

/*
 * A point in the frame of the support a foot is carried by at a film second:
 * the window begun by then that ends last, the later declared of two that end
 * together, else the world floor.
 */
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

/*
 * Whether a reading at a second replaces the worst so far. Any positive reading
 * replaces none. Beyond that, a reading must exceed the worst by more than
 * `TIE`; within it, the readings tie and the earlier second wins. Seconds are
 * the grid's own instants, so they compare exactly. The feet are read left
 * before right and each in time and socket order, so a tie at the same second
 * keeps the reading already taken.
 */
function worse(
  value: number,
  t: number,
  worst: IAutoMovieMotionHumanAuditMeasure,
): boolean {
  if (worst.where === "none") return value > worst.value;
  if (value > worst.value + AutoMovieMotionHumanAuditContact.TIE) return true;
  return (
    value >= worst.value - AutoMovieMotionHumanAuditContact.TIE &&
    t < worst.time
  );
}

/*
 * The alternatives of `MeasurePart`'s site.
 */
type MeasurePart = "leftFoot" | "rightFoot";

/*
 * The world floor, the support of a foot that no window has declared one for.
 */
const GROUND: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" };
