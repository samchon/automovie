import type { IAutoMovieMotionHumanGrapple, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanSupport, AutoMovieHumanSide, IAutoMovieMotionHumanLieDown } from "@automovie/interface";
import { GET_UP_POSES } from "../GET_UP_POSES";
import { LIE_DOWN_POSES } from "../LIE_DOWN_POSES";

import { is as grappleSumoIs } from "../grapple-sumo/is";
import { keys as grappleSumoKeys } from "../grapple-sumo/keys";
import { shoulderKeys as grappleStancesShoulderKeys } from "./shoulderKeys";
import type { IRow as IGrappleStancesRow } from "./IRow";
import { rows as grappleStancesRows } from "./rows";
import { other as grappleStancesOther } from "./other";
import type { IEntry as IGrappleStancesEntry } from "./IEntry";
import { prepareStance as grappleStancesPrepareStance } from "./prepareStance";
import { feet as grappleStancesFeet } from "./feet";
import { timed as grappleStancesTimed } from "./timed";
import { SHARES as GRAPPLE_STANCES_SHARES } from "./SHARES";

/*
 * Floor support keys and hand regions for preplanned grappling performances.
 * The phase shares, turns and body angles are provisional staging values. The
 * IJF atlas identifies the judo silhouettes, and UWW's rules distinguish the
 * freestyle and Greco-Roman contact vocabularies. The phase separation follows
 * Imamura et al. (2006, PMID 24357984) and Yamashita et al. (2020, PMC7739678).
 * The studies do not supply these choreography values.
 */

/**
 * Author the support keys over the two actors' shared scene length.
 * Parameter p: The scene.
 * Parameter end: The scene's length, seconds.
 * Parameter body: The performer's body.
 * Parameter partner: The partner's body, which a sumo tachiai's contact gap
 * reads.
 * Parameter pitch: A sumo tachiai's trunk pitch, degrees, as the support fit
 * takes it (`grappleSumo.keys`); the charge pose's own when absent.
 * Returns: The timed support keys.
 */
export function keys(
  p: IAutoMovieMotionHumanGrapple.IParams,
  end: number,
  body: IAutoMovieMotionHumanBody,
  partner: IAutoMovieMotionHumanBody,
  pitch?: number,
): readonly IAutoMovieMotionHumanSupport.IStance[] {
  if (grappleSumoIs(p.kind))
    return grappleSumoKeys({ ...p, kind: p.kind }, end, body, partner, pitch);
  if (p.kind === "seoiNage" && p.outcome !== "denied")
    return grappleStancesShoulderKeys(p.role, p.side ?? "right", end);
  const row: IGrappleStancesRow = grappleStancesRows[p.kind];
  const lead: AutoMovieHumanSide = p.side ?? "right";
  const receiver: boolean = p.role === "receiver";
  const step: AutoMovieHumanSide = receiver ? grappleStancesOther(lead) : lead;
  const direction: number = lead === "right" ? 1 : -1;
  const entry: IGrappleStancesEntry = receiver ? row.receiver : row.initiator;
  const stanceOf: (ratio: number) => IAutoMovieMotionHumanLieDown.IPose =
    grappleStancesPrepareStance(entry, direction);
  const turn: number = direction * entry.turn;
  const complete: boolean = p.outcome !== "denied";
  const down: boolean = complete && receiver && row.finish !== "reset";
  const kneeling: boolean = complete && !receiver && row.finish === "hold";
  const result: IAutoMovieMotionHumanGrapple.Kind = p.kind;
  const floorPose: IAutoMovieMotionHumanLieDown.IPose =
    result === "guardPass"
      ? {
          ...LIE_DOWN_POSES.supine,
          joints: {
            ...LIE_DOWN_POSES.supine.joints,
            leftUpperLeg: [32, 8, 0],
            rightUpperLeg: [32, 8, 0],
            leftLowerLeg: [24, 0, 0],
            rightLowerLeg: [24, 0, 0],
          },
        }
      : LIE_DOWN_POSES.supine;
  const low: readonly IAutoMovieMotionHumanSupport.IContact[] = [
    { part: "leftKnee", kind: "bear" },
    { part: "rightKnee", kind: "bear" },
  ];
  const sitting: readonly IAutoMovieMotionHumanSupport.IContact[] = [
    { part: "seat", kind: "bear" },
    ...grappleStancesFeet(),
  ];
  const back: readonly IAutoMovieMotionHumanSupport.IContact[] = [
    { part: "back", kind: "bear" },
  ];

  return grappleStancesTimed(
    [
      {
        ratio: GRAPPLE_STANCES_SHARES.ready,
        key: {
          event: "ready",
          contacts: grappleStancesFeet(),
          prefer: stanceOf(0.3),
        },
      },
      {
        ratio: GRAPPLE_STANCES_SHARES.entry,
        key: {
          event: "entry",
          contacts: grappleStancesFeet(step),
          prefer: stanceOf(1),
          turn,
        },
      },
      {
        ratio: GRAPPLE_STANCES_SHARES.transfer,
        key: down
          ? {
              event: "matTransfer",
              contacts: sitting,
              prefer: LIE_DOWN_POSES.sit,
              turn,
            }
          : {
              event: complete ? "transfer" : "interrupted",
              contacts: grappleStancesFeet(grappleStancesOther(step)),
              prefer: stanceOf(0.7),
              turn: turn * 0.6,
            },
      },
      {
        ratio: GRAPPLE_STANCES_SHARES.settled,
        key: down
          ? { event: "settled", contacts: back, prefer: floorPose, turn }
          : kneeling
            ? {
                event: "settled",
                contacts: low,
                prefer: LIE_DOWN_POSES.kneel,
                turn: turn * 0.6,
              }
            : {
                event: "supportRegained",
                contacts: grappleStancesFeet(step),
                prefer: stanceOf(0.12),
              },
      },
      {
        ratio: GRAPPLE_STANCES_SHARES.recovered,
        key:
          down || kneeling
            ? {
                event: "recoveredOnMat",
                contacts: down ? back : low,
                prefer: down ? floorPose : LIE_DOWN_POSES.kneel,
                turn: down ? turn : turn * 0.6,
              }
            : {
                event:
                  result === "mmaReset" && complete
                    ? "separated"
                    : "recovered",
                contacts: grappleStancesFeet(grappleStancesOther(step)),
                prefer: GET_UP_POSES.stood,
              },
      },
    ],
    end,
  );
}
