import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";
import { clinch } from "./clinch";
import { grappleSumo } from "./grappleSumo";
import { LIE_DOWN_POSES_POSES } from "../../compose/floor/lieDownPoses";
import { GET_UP_POSES_POSES } from "../../compose/floor/getUpPoses";

/*
 * Floor support keys and hand regions for preplanned grappling performances.
 * The phase shares, turns and body angles are provisional staging values. The
 * IJF atlas identifies the judo silhouettes, and UWW's rules distinguish the
 * freestyle and Greco-Roman contact vocabularies. The phase separation follows
 * Imamura et al. (2006, PMID 24357984) and Yamashita et al. (2020, PMC7739678).
 * The studies do not supply these choreography values.
 */
export namespace grappleStances {
  /*
   * Shared shoulder-exchange entry and release beat, as a share of the take.
   */
  export const SHOULDER_ENTRY: number = 0.34;

  /*
   * Read the default duration for a scene, in seconds.
   */
  export function seconds(kind: IAutoMovieMotionHumanGrapple.Kind): number {
    return grappleSumo.is(kind)
      ? grappleSumo.seconds(kind)
      : rows[kind].seconds;
  }

  /*
   * Resolve visible reach sites relative to the partner.
   */
  export function regions(
    kind: IAutoMovieMotionHumanGrapple.Kind,
    side: AutoMovieHumanSide,
  ): Readonly<Partial<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>> {
    if (grappleSumo.is(kind)) return grappleSumo.regions(kind);
    const grip: IRow["grip"] = rows[kind].grip;
    switch (grip) {
      case "collarSleeve": {
        const paired: ReturnType<typeof clinch.regions> = clinch.regions(
          "collarSleeve",
          side,
        );
        return { left: paired.left.region, right: paired.right.region };
      }
      case "oneLeg":
        return side === "right"
          ? { right: "thighFrontLeft" }
          : { left: "thighFrontRight" };
      case "bothLegs":
        return { left: "thighFrontRight", right: "thighFrontLeft" };
      case "shoulders":
        return { left: "shoulderRight", right: "shoulderLeft" };
      case "mat":
        return side === "right"
          ? { left: "shoulderRight" }
          : { right: "shoulderLeft" };
    }
  }

  /*
   * Author the support keys over the two actors' shared scene duration.
   * Parameter p: The scene.
   * Parameter duration: The scene's seconds.
   * Parameter body: The performer's body.
   * Parameter partner: The partner's body, which a sumo tachiai's contact gap
   * reads.
   * Parameter pitch: A sumo tachiai's trunk pitch, degrees, as the support fit
   * takes it (`grappleSumo.keys`); the charge pose's own when absent.
   * Returns: The timed support keys.
   */
  export function keys(
    p: IAutoMovieMotionHumanGrapple.IParams,
    duration: number,
    body: IAutoMovieMotionHumanBody,
    partner: IAutoMovieMotionHumanBody,
    pitch?: number,
  ): readonly IAutoMovieMotionHumanSupport.IStance[] {
    if (grappleSumo.is(p.kind))
      return grappleSumo.keys(
        { ...p, kind: p.kind },
        duration,
        body,
        partner,
        pitch,
      );
    if (p.kind === "seoiNage" && p.outcome !== "denied")
      return shoulderKeys(p.role, p.side ?? "right", duration);
    const row: IRow = rows[p.kind];
    const lead: AutoMovieHumanSide = p.side ?? "right";
    const receiver: boolean = p.role === "receiver";
    const step: AutoMovieHumanSide = receiver ? other(lead) : lead;
    const direction: number = lead === "right" ? 1 : -1;
    const entry: IEntry = receiver ? row.receiver : row.initiator;
    const stanceOf: (share: number) => IAutoMovieMotionHumanLieDown.IPose =
      prepareStance(entry, direction);
    const turn: number = direction * entry.turn;
    const complete: boolean = p.outcome !== "denied";
    const down: boolean = complete && receiver && row.finish !== "reset";
    const kneeling: boolean = complete && !receiver && row.finish === "hold";
    const result: IAutoMovieMotionHumanGrapple.Kind = p.kind;
    const floorPose: IAutoMovieMotionHumanLieDown.IPose =
      result === "guardPass"
        ? {
            ...LIE_DOWN_POSES_POSES.supine,
            joints: {
              ...LIE_DOWN_POSES_POSES.supine.joints,
              leftUpperLeg: [32, 8, 0],
              rightUpperLeg: [32, 8, 0],
              leftLowerLeg: [24, 0, 0],
              rightLowerLeg: [24, 0, 0],
            },
          }
        : LIE_DOWN_POSES_POSES.supine;
    const low: readonly IAutoMovieMotionHumanSupport.IContact[] = [
      { part: "leftKnee", kind: "bear" },
      { part: "rightKnee", kind: "bear" },
    ];
    const sitting: readonly IAutoMovieMotionHumanSupport.IContact[] = [
      { part: "seat", kind: "bear" },
      ...feet(),
    ];
    const back: readonly IAutoMovieMotionHumanSupport.IContact[] = [
      { part: "back", kind: "bear" },
    ];

    return timed(
      [
        {
          share: SHARES.ready,
          key: {
            event: "ready",
            contacts: feet(),
            prefer: stanceOf(0.3),
          },
        },
        {
          share: SHARES.entry,
          key: {
            event: "entry",
            contacts: feet(step),
            prefer: stanceOf(1),
            turn,
          },
        },
        {
          share: SHARES.transfer,
          key: down
            ? {
                event: "matTransfer",
                contacts: sitting,
                prefer: LIE_DOWN_POSES_POSES.sit,
                turn,
              }
            : {
                event: complete ? "transfer" : "interrupted",
                contacts: feet(other(step)),
                prefer: stanceOf(0.7),
                turn: turn * 0.6,
              },
        },
        {
          share: SHARES.settled,
          key: down
            ? { event: "settled", contacts: back, prefer: floorPose, turn }
            : kneeling
              ? {
                  event: "settled",
                  contacts: low,
                  prefer: LIE_DOWN_POSES_POSES.kneel,
                  turn: turn * 0.6,
                }
              : {
                  event: "supportRegained",
                  contacts: feet(step),
                  prefer: stanceOf(0.12),
                },
        },
        {
          share: SHARES.recovered,
          key:
            down || kneeling
              ? {
                  event: "recoveredOnMat",
                  contacts: down ? back : low,
                  prefer: down ? floorPose : LIE_DOWN_POSES_POSES.kneel,
                  turn: down ? turn : turn * 0.6,
                }
              : {
                  event:
                    result === "mmaReset" && complete
                      ? "separated"
                      : "recovered",
                  contacts: feet(other(step)),
                  prefer: GET_UP_POSES_POSES.stood,
                },
        },
      ],
      duration,
    );
  }

  /*
   * Illustrative poses separate moving silhouettes within the same rules
   * family.
   */
  const rows: Readonly<
    Record<Exclude<IAutoMovieMotionHumanGrapple.Kind, grappleSumo.Kind>, IRow>
  > = {
    seoiNage: {
      seconds: 3.5,
      initiator: { turn: 80, pitch: 25, roll: 0, twist: -15, depth: 34 },
      receiver: { turn: -16, pitch: 20, roll: -6, twist: 10, depth: 24 },
      finish: "back",
      grip: "collarSleeve",
    },
    oGoshi: {
      seconds: 3.8,
      initiator: { turn: 97, pitch: 15, roll: 12, twist: -16, depth: 30 },
      receiver: { turn: -24, pitch: 12, roll: 13, twist: 14, depth: 20 },
      finish: "back",
      grip: "collarSleeve",
    },
    oSotoGari: {
      seconds: 3.4,
      initiator: { turn: 27, pitch: 12, roll: -8, twist: 10, depth: 21 },
      receiver: { turn: -17, pitch: -22, roll: 7, twist: 8, depth: 24 },
      finish: "back",
      grip: "collarSleeve",
    },
    deAshiHarai: {
      seconds: 3,
      initiator: { turn: 39, pitch: 7, roll: -5, twist: -9, depth: 14 },
      receiver: { turn: -41, pitch: -11, roll: -16, twist: 15, depth: 18 },
      finish: "back",
      grip: "collarSleeve",
    },
    singleLeg: {
      seconds: 3.8,

      // The lowered stage picture brings the working shoulder toward the
      // partner's thigh before the grip closes.
      initiator: { turn: 23, pitch: 45, roll: 15, twist: 10, depth: 56 },
      receiver: { turn: -33, pitch: 12, roll: -14, twist: 9, depth: 35 },
      finish: "back",
      grip: "oneLeg",
    },
    doubleLeg: {
      seconds: 3.6,
      initiator: { turn: 9, pitch: 45, roll: 0, twist: 1, depth: 58 },
      receiver: { turn: -10, pitch: -12, roll: 0, twist: 0, depth: 40 },
      finish: "back",
      grip: "bothLegs",
    },
    grecoRoman: {
      seconds: 3.8,
      initiator: { turn: 54, pitch: 10, roll: 7, twist: -24, depth: 22 },
      receiver: {
        turn: -34,
        pitch: -12,
        roll: 10,
        twist: 16,
        depth: 19,
        armSpread: 28,
      },
      finish: "back",
      grip: "shoulders",
    },
    judoHold: {
      seconds: 5,
      initiator: { turn: 24, pitch: 19, roll: 12, twist: -10, depth: 46 },
      receiver: { turn: -32, pitch: -8, roll: -12, twist: 16, depth: 45 },
      finish: "hold",
      grip: "mat",
    },
    wrestlingFall: {
      seconds: 5,
      initiator: { turn: 38, pitch: 29, roll: -8, twist: -14, depth: 48 },
      receiver: { turn: -42, pitch: 4, roll: 8, twist: 18, depth: 49 },
      finish: "hold",
      grip: "mat",
    },
    guardPass: {
      seconds: 6,
      initiator: { turn: 47, pitch: 28, roll: 8, twist: -12, depth: 50 },
      receiver: { turn: -22, pitch: 12, roll: -17, twist: 12, depth: 47 },
      finish: "hold",
      grip: "mat",
    },
    mmaReset: {
      seconds: 4.2,
      initiator: { turn: 19, pitch: 18, roll: 2, twist: -10, depth: 34 },
      receiver: { turn: -21, pitch: 16, roll: -5, twist: 12, depth: 31 },
      finish: "reset",
      grip: "shoulders",
    },
  };

  /*
   * Unscaled shares at which the paired floor keys arrive.
   */
  const SHARES = {
    ready: 0.18,
    entry: 0.38,
    transfer: 0.61,
    settled: 0.78,
    recovered: 1,
  } as const;

  /*
   * Both feet bearing, with one optionally set down anew by the support law.
   */
  function feet(
    step?: AutoMovieHumanSide,
  ): readonly IAutoMovieMotionHumanSupport.IContact[] {
    return ["left", "right"].map(
      (side: string): IAutoMovieMotionHumanSupport.IContact => ({
        part: side === "left" ? "leftFoot" : "rightFoot",
        kind: "bear",
        ...(side === step ? { step: true } : {}),
      }),
    );
  }

  /*
   * Switch an authored lead side.
   */
  function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "left" ? "right" : "left";
  }

  /*
   * Prepare the standing stance which lets the pelvis and trunk turn
   * separately.
   * Parameter entry: The actor's entry.
   * Parameter direction: 1 for a right lead, -1 for a left.
   * Returns: The reader of the stance by the share of the entry.
   */
  function prepareStance(
    entry: IEntry,
    direction: number,
  ): (share: number) => IAutoMovieMotionHumanLieDown.IPose {
    const tilt: number = direction * entry.roll;
    const twist: number = direction * entry.twist;
    const spread: number = entry.armSpread ?? 0;
    return (share: number): IAutoMovieMotionHumanLieDown.IPose => {
      const depth: number = entry.depth * share;
      const armSpread: number = 12 + spread * share;
      return {
        pitch: entry.pitch * share,
        roll: tilt * share,
        joints: {
          spine: [0, 0, twist * share * 0.4],
          chest: [0, 0, twist * share * 0.6],
          leftUpperLeg: [depth, 7, 0],
          rightUpperLeg: [depth, 7, 0],
          leftLowerLeg: [depth, 0, 0],
          rightLowerLeg: [depth, 0, 0],
          leftUpperArm: [16 * share, armSpread, 0],
          rightUpperArm: [16 * share, armSpread, 0],
          leftLowerArm: [35 * share, 0, 0],
          rightLowerArm: [35 * share, 0, 0],
        },
      };
    };
  }

  /*
   * Prepare the shared planted turn and the receiver's cleared mat poses.
   */
  function shoulderKeys(
    role: IAutoMovieMotionHumanGrapple.Role,
    lead: AutoMovieHumanSide,
    duration: number,
  ): readonly IAutoMovieMotionHumanSupport.IStance[] {
    const receiver: boolean = role === "receiver";
    const direction: number = lead === "right" ? 1 : -1;
    const turn: number = direction * (receiver ? 1 : 24);
    const entry: IEntry = {
      ...(receiver ? rows.seoiNage.receiver : rows.seoiNage.initiator),
      depth: receiver ? 20 : 28,
      pitch: receiver ? 8 : 22,
    };
    const stanceOf: (share: number) => IAutoMovieMotionHumanLieDown.IPose =
      prepareStance(entry, direction);
    const ready: IAutoMovieMotionHumanSupport.IStance = {
      event: "ready",
      contacts: feet(),
      prefer: stanceOf(receiver ? 0.18 : 0.2),
    };
    const loaded: IAutoMovieMotionHumanSupport.IStance = {
      event: "entry",
      contacts: feet(),
      prefer: stanceOf(receiver ? 0.78 : 1),
      turn,
    };
    if (!receiver)
      return timed(
        [
          { share: 0.12, key: ready },
          { share: SHOULDER_ENTRY, key: loaded },
          {
            share: 0.61,
            key: {
              ...loaded,
              event: "transfer",
              prefer: stanceOf(0.7),
            },
          },
          {
            share: 0.79,
            key: {
              ...loaded,
              event: "supportRegained",
              prefer: stanceOf(0.15),
              turn: turn * 0.3,
            },
          },
          {
            share: 1,
            key: {
              ...ready,
              event: "recovered",
              prefer: GET_UP_POSES_POSES.stood,
            },
          },
        ],
        duration,
      );

    // The arms clear the floor during the roll, so they cannot lift the pelvis.
    const seated: IAutoMovieMotionHumanLieDown.IPose = {
      ...LIE_DOWN_POSES_POSES.sit,
      joints: {
        ...LIE_DOWN_POSES_POSES.sit.joints,
        leftUpperArm: [25, 20, 0],
        rightUpperArm: [25, 20, 0],
        leftLowerArm: [55, 0, 0],
        rightLowerArm: [55, 0, 0],
      },
    };
    const settled: IAutoMovieMotionHumanSupport.IStance = {
      event: "settled",
      contacts: [{ part: "back", kind: "bear" }],
      prefer: {
        ...LIE_DOWN_POSES_POSES.supine,
        joints: {
          ...LIE_DOWN_POSES_POSES.supine.joints,
          leftUpperLeg: [10, 8, 0],
          rightUpperLeg: [10, 8, 0],
          leftLowerLeg: [10, 0, 0],
          rightLowerLeg: [10, 0, 0],
        },
      },
      turn,
    };
    return timed(
      [
        { share: 0.12, key: ready },
        { share: SHOULDER_ENTRY, key: loaded },
        {
          share: 0.56,
          key: {
            event: "matTransfer",
            contacts: [{ part: "seat", kind: "bear" }, ...feet()],
            prefer: seated,
            turn,
          },
        },
        { share: 0.79, key: settled },
        { share: 1, key: { ...settled, event: "recoveredOnMat" } },
      ],
      duration,
    );
  }

  /*
   * Convert cumulative phase shares to the support owner's durations.
   * Parameter keys: The support keys, each with the cumulative share at which it
   * ends.
   * Parameter duration: The scene's seconds.
   * Returns: The support keys with their durations.
   */
  function timed(
    keys: readonly ITimed[],
    duration: number,
  ): readonly IAutoMovieMotionHumanSupport.IStance[] {
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
    let before: number = 0;
    for (const { key, share } of keys) {
      stances.push({ ...key, duration: duration * (share - before) });
      before = share;
    }
    return stances;
  }

  /*
   * A support key with the cumulative share at which it ends.
   */
  interface ITimed {
    /*
     * The cumulative share at which the key ends.
     */
    share: number;
    /*
     * The support key.
     */
    key: IAutoMovieMotionHumanSupport.IStance;
  }

  /*
   * Whether the receiver finishes on the back, or the actors separate standing.
   */
  type Finish = "back" | "hold" | "reset";

  /*
   * Visible character of one actor's entry, by pelvis and trunk angles in
   * degrees.
   */
  interface IEntry {
    /*
     * Pelvis turn toward the actor's lead side.
     */
    turn: number;
    /*
     * Trunk forward inclination at the entry.
     */
    pitch: number;
    /*
     * Trunk tilt toward the actor's lead side.
     */
    roll: number;
    /*
     * Trunk twist relative to the pelvis.
     */
    twist: number;
    /*
     * Hip and knee flexion of the entry.
     */
    depth: number;
    /*
     * Additional outward arm angle for free hands during the staged pose.
     */
    armSpread?: number;
  }

  /*
   * Paired preferences and contact family for a staged scene.
   */
  interface IRow {
    /*
     * Default scene length in seconds.
     */
    seconds: number;
    /*
     * Initiating actor's entry.
     */
    initiator: IEntry;
    /*
     * Receiving actor's response.
     */
    receiver: IEntry;
    /*
     * The shared transition to the final supports.
     */
    finish: Finish;
    /*
     * Initiator's right-lead grip family.
     */
    grip: RowGrip;
  }
}

/*
 * The alternatives of `RowGrip`'s site.
 */
type RowGrip = "collarSleeve" | "oneLeg" | "bothLegs" | "shoulders" | "mat";
