import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionWeaponContact,
  IAutoMovieMotionWeaponPath,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { HumanWeaponBones } from "./HumanWeaponBones";
import { HumanWeaponGirth } from "./HumanWeaponGirth";
import type { HumanWeaponRecord } from "./HumanWeaponRecord";
import { HumanWeaponSample } from "./HumanWeaponSample";
import { HumanWeaponTable } from "./HumanWeaponTable";

/*
 * A striking limb as the capsule weapons the performance's joint contact
 * resolution sweeps: the limb's joints read from the striking action's own free
 * trajectory, its posture fitted at the asked second, which is what the figure
 * shows until the performance commits a stop, so the resolution meets the limb
 * as it moves, wherever along it a body is first met. The performer's displayed
 * bones cannot serve: a performer reading their own body is read as they
 * entered the action (`IHumanActionContext.performer`), which left the capsules
 * on the entry's resting limb. A limb that narrows from one joint to the next
 * is a tapered capsule between the two girths, so a capsule never carries the
 * widest girth of its segment to the joint where the shown limb has narrowed.
 */
export namespace HumanWeapon {
  /*
   * How long past the planned contact a striking limb stays a weapon and its
   * stop is looked for, seconds, every strike's limb alike (provisional: the
   * through-travel's settling).
   */
  export const TAIL: number = 0.1;

  /*
   * The striking action's free trajectory: its posture at a film second before any
   * committed stop moves it.
   * Parameter seconds: Film seconds.
   * Parameter channels: Optional demands whose observed values equal the complete
   * trajectory; unsupported producers return the complete posture.
   * Parameter resolution: Optional exact FK supplier borrowed only for this
   * synchronous sample, never retained by the trajectory.
   * Parameter projection: Optional lazy genuine same-body ROM metadata supplier for
   * this unchanged-table sample; never retained, and legacy trajectories may
   * ignore it.
   * Returns: The posture.
   */
  export type Trajectory = (
    seconds: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    projection?: () => ReturnType<typeof prepareHumanPostureProjection>,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * A striking arm at a film second, fitted on its action's free trajectory: the
   * shoulder, the elbow, the wrist, and the fist's axis end one forearm radius
   * behind the knuckles, so a capsule of that radius from the wrist ends on the
   * knuckles.
   * Parameter body: The performer's body.
   * Parameter trajectory: The action's free trajectory.
   * Parameter side: The arm's side.
   * Parameter seconds: Film seconds.
   * Returns: The four axis ends, world metres.
   */
  export function arm(
    body: IAutoMovieMotionHumanBody,
    trajectory: Trajectory,
    side: AutoMovieHumanSide,
    seconds: number,
    near?: Parameters<typeof HumanWeaponBones>[5],
    kept?: Parameters<typeof HumanWeaponBones>[6],
    prepared?: Parameters<typeof HumanWeaponBones>[7],
  ): IAutoMovieVector3[] {
    return posed(
      body,
      HumanWeaponBones(
        body,
        trajectory,
        seconds,
        ENDS[`${side}Arm`],
        undefined,
        near,
        kept,
        prepared,
      ),
      side,
    );
  }

  /*
   * The endpoint reader of a striking limb, prepared once by the plan whose
   * chain reads that limb at every second it scans, and passed to `arm` or
   * `leg`.
   * Parameter body: The performer's body.
   * Parameter limb: The striking limb.
   * Returns: The reader of the limb's three joint frames on a posed body.
   */
  export function frames(
    body: IAutoMovieMotionHumanBody,
    limb: AutoMovieHumanLimb,
  ): ReturnType<typeof poseBones.prepare> {
    return poseBones.prepare(body, ENDS[limb]);
  }

  /*
   * An arm's axis ends on posed bones: the shoulder, the elbow, the wrist, and
   * the fist's axis end one forearm radius behind the knuckles.
   * Parameter body: The arm's body.
   * Parameter bones: Its posed bones, world frame.
   * Parameter side: The arm's side.
   * Returns: The four axis ends, world metres.
   */
  export function posed(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    side: AutoMovieHumanSide,
  ): IAutoMovieVector3[] {
    const hand: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
    const knuckles: IAutoMovieVector3 =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"],
        hand,
      ).point;
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      knuckles,
      hand.worldPosition,
    );
    const length: number = AutoMovieEngineVector3.length(reach);
    const r: number = body.measure.forearmRadius;
    return [
      bones.get(`${side}UpperArm`)!.worldPosition,
      bones.get(`${side}LowerArm`)!.worldPosition,
      hand.worldPosition,
      AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineVector3.scale(
          reach,
          Math.max(0, length - r) / Math.max(1e-9, length),
        ),
      ),
    ];
  }

  /*
   * A striking leg at a film second, fitted on its action's free trajectory: the
   * hip, the knee, the ankle and the ball of the foot.
   * Parameter body: The performer's body.
   * Parameter trajectory: The action's free trajectory.
   * Parameter side: The leg's side.
   * Parameter seconds: Film seconds.
   * Returns: The four axis ends, world metres.
   */
  export function leg(
    body: IAutoMovieMotionHumanBody,
    trajectory: Trajectory,
    side: AutoMovieHumanSide,
    seconds: number,
    near?: Parameters<typeof HumanWeaponBones>[5],
    kept?: Parameters<typeof HumanWeaponBones>[6],
    prepared?: Parameters<typeof HumanWeaponBones>[7],
  ): IAutoMovieVector3[] {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      HumanWeaponBones(
        body,
        trajectory,
        seconds,
        ENDS[`${side}Leg`],
        LEG_CHANNELS[side],
        near,
        kept,
        prepared,
      );
    const foot: IAutoMovieResolvedBone = bones.get(`${side}Foot`)!;
    return [
      bones.get(`${side}UpperLeg`)!.worldPosition,
      bones.get(`${side}LowerLeg`)!.worldPosition,
      foot.worldPosition,
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"],
        foot,
      ).point,
    ];
  }

  /*
   * A limb's capsules.
   */
  export interface IChain {
    /*
     * One id per capsule, from the trunk outward.
     */
    ids: readonly string[];

    /*
     * The limb that carries them.
     */
    limb: IAutoMovieMotionWeaponPath["limb"];

    /*
     * The radii at each capsule's two axis ends, metres: equal for a capsule of
     * one radius, unequal for a tapered capsule, as a limb narrows from one
     * joint's girth to the next.
     */
    radii: readonly ChainRadiiItem[];

    /*
     * Film second they become live.
     */
    from: number;

    /*
     * Film second they stop being live.
     */
    to: number;

    /*
     * The reader of the record the ends are read on: kept ends hold while it
     * returns the same object.
     */
    on: HumanWeaponRecord;

    /*
     * The capsules' axis ends at a film second, one more than the capsules:
     * capsule `i` runs from end `i` to end `i + 1`.
     * Parameter seconds: Film seconds.
     * Returns: World metres.
     */
    ends(seconds: number): readonly IAutoMovieVector3[];

    /*
     * The same ends with the limb's fits continued from a neighbouring second's
     * and their seeds returned (`HumanWeaponTable.reader`); the capsules
     * read the trajectory through it when it is given.
     */
    read?: HumanWeaponTable.IRead;
  }

  /*
   * A limb's capsules as weapons.
   * Parameter chain: The capsules.
   * Returns: One weapon per id.
   * When the radii do not match the ids.
   */
  export function capsules(chain: IChain): IAutoMovieMotionWeaponPath[] {
    if (chain.radii.length !== chain.ids.length)
      throw new Error("A weapon chain has one radius per capsule");

    // The chain's ends are its action's trajectory posed at a second: a pure
    // function of the second on the law's solved geometry. A reader of
    // several capsules of the chain reads them together (`IChain` of
    // `IAutoMovieMotionWeaponPath`, `HumanWeaponSample.sample`), so the
    // limb is posed once a second for all of them.
    function ends(seconds: number): readonly IAutoMovieVector3[] {
      return chain.read === undefined
        ? chain.ends(seconds)
        : chain.read(seconds).ends;
    }
    return chain.ids.map(
      (id: string, i: number): IAutoMovieMotionWeaponPath => ({
        id,
        limb: chain.limb,
        ...radius(chain.radii[i]!),
        from: chain.from,
        to: chain.to,
        path: (seconds: number): IAutoMovieVector3 => ends(seconds)[i]!,
        tail: (seconds: number): IAutoMovieVector3 => ends(seconds)[i + 1]!,
        chain: { ends, index: i },
      }),
    );
  }

  /*
   * A weapon's actual centre and optional other capsule end, world metres.
   */
  export type IAxis = readonly [
    IAutoMovieVector3,
    IAutoMovieVector3 | undefined,
  ];

  /*
   * Read both ends of one weapon in one synchronous sample.
   * Parameter weapon: The original plan weapon, before consumer adapters wrap it.
   * Parameter seconds: The exact film second requested by the consumer.
   * Returns: Its centre and optional capsule end.
   */
  export function read(
    weapon: IAutoMovieMotionWeaponPath,
    seconds: number,
  ): IAxis {
    return HumanWeaponSample.read(weapon, seconds);
  }

  /*
   * Read requested weapons together at one exact second and context state.
   * Parameter weapons: Original plan weapons in the consumer's existing order.
   * Parameter seconds: The exact film second of this synchronous sample.
   * Returns: One axis per requested weapon, keyed by its original identity.
   */
  export function sample(
    weapons: readonly IAutoMovieMotionWeaponPath[],
    seconds: number,
  ): ReadonlyMap<IAutoMovieMotionWeaponPath, IAxis> {
    return HumanWeaponSample.sample(weapons, seconds);
  }

  /*
   * A shown leg's girths at its joints (`HumanWeaponGirth.legRadii`).
   */
  export const legRadii: typeof HumanWeaponGirth.legRadii =
    HumanWeaponGirth.legRadii;

  /*
   * A shown arm's girths at its joints (`HumanWeaponGirth.armRadii`).
   */
  export const armRadii: typeof HumanWeaponGirth.armRadii =
    HumanWeaponGirth.armRadii;

  /*
   * A chain capsule's radius at a share of its axis
   * (`HumanWeaponGirth.girth`).
   */
  export const girth: typeof HumanWeaponGirth.girth = HumanWeaponGirth.girth;

  /*
   * The first of an action's resolved contacts.
   * Parameter events: The action's weapons' contacts.
   * Returns: The earliest, or null when the weapons met nothing.
   */
  export function first(
    events: readonly IAutoMovieMotionWeaponContact[],
  ): IAutoMovieMotionWeaponContact | null {
    let best: IAutoMovieMotionWeaponContact | null = null;
    for (const e of events)
      if (best === null || e.seconds < best.seconds) best = e;
    return best;
  }

  /*
   * The axis of one capsule of a chain.
   * Parameter chain: The capsules.
   * Parameter id: The capsule's id.
   * Parameter seconds: Film seconds.
   * Returns: Its two axis ends, world metres.
   * When the chain has no such capsule.
   */
  export function axis(
    chain: Pick<IChain, AxisChain>,
    id: string,
    seconds: number,
  ): readonly [IAutoMovieVector3, IAutoMovieVector3] {
    const i: number = chain.ids.indexOf(id);
    if (i < 0) throw new Error(`A weapon chain has no capsule "${id}"`);
    const ends: readonly IAutoMovieVector3[] = chain.ends(seconds);
    return [ends[i]!, ends[i + 1]!];
  }

  /*
   * A capsule's radius members as a weapon carries them: a tail radius only
   * where the capsule tapers.
   */
  function radius(
    radii: RadiusRadii,
  ): Pick<IAutoMovieMotionWeaponPath, RadiusResult> {
    return radii[0] === radii[1]
      ? { radius: radii[0] }
      : { radius: radii[0], tailRadius: radii[1] };
  }
}

/*
 * The alternatives of `AxisChain`'s site.
 */
type AxisChain = "ids" | "ends";

/*
 * The alternatives of `RadiusResult`'s site.
 */
type RadiusResult = "radius" | "tailRadius";

/*
 * A capsule's radii at its two axis ends, metres.
 */
type RadiusRadii = readonly [number, number];

/*
 * A chain capsule's radii at its two axis ends, metres.
 */
type ChainRadiiItem = readonly [number, number];

/*
 * Fixed demanded limb outputs; FK still admits all joints and computes every
 * required ancestor.
 */
const ENDS: Readonly<
  Record<AutoMovieHumanLimb, ReadonlySet<AutoMovieHumanoidBone>>
> = {
  leftArm: new Set<AutoMovieHumanoidBone>([
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
  ]),
  rightArm: new Set<AutoMovieHumanoidBone>([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]),
  leftLeg: new Set<AutoMovieHumanoidBone>([
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
  ]),
  rightLeg: new Set<AutoMovieHumanoidBone>([
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ]),
};

/*
 * A striking leg depends on its base and trunk, while arms are fitted later and
 * cannot move it.
 */
const LEG_CHANNELS: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieMotionHumanChannel[]>
> = {
  left: ["root", "trunk", "leftLeg"],
  right: ["root", "trunk", "rightLeg"],
};
