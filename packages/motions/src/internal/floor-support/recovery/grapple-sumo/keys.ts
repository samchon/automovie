import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanSupport, AutoMovieHumanSide } from "@automovie/interface";
import { GET_UP_POSES } from "../GET_UP_POSES";
import { LIE_DOWN_POSES } from "../LIE_DOWN_POSES";

import type { IParams as IGrappleSumoParams } from "./IParams";
import { CHARGE as GRAPPLE_SUMO_CHARGE } from "./CHARGE";
import { LINES as GRAPPLE_SUMO_LINES } from "./LINES";
import { prepareChest as grappleFrontPrepareChest } from "../../../grappling/grapple-front/prepareChest";
import type { ITimed as IGrappleSumoTimed } from "./ITimed";
import { SHIKIRI as GRAPPLE_SUMO_SHIKIRI } from "./SHIKIRI";
import { CROUCH as GRAPPLE_SUMO_CROUCH } from "./CROUCH";
import { TACHIAI as GRAPPLE_SUMO_TACHIAI } from "./TACHIAI";
import { FINISH as GRAPPLE_SUMO_FINISH } from "./FINISH";
import { DRIVE as GRAPPLE_SUMO_DRIVE } from "./DRIVE";
import { STEP as GRAPPLE_SUMO_STEP } from "./STEP";

/*
 * The sumo bouts of the grapple law: both wrestlers crouch at the shikiri lines
 * with their fists down, charge at the tachiai into contact, and the initiator
 * either drives the receiver back out of the ring with the hands pushing up at
 * the sides of the chest (oshi-dashi) or hands on the belt (yori-kiri), or
 * throws him with an overarm belt grip (uwate-nage) onto the clay.
 *
 * The staging is from the shikiri lines: the lines lie 70 cm apart and the ring
 * is 4.55 m across (the Japan Sumo Association's introduction and the dohyō's
 * description, from a search), each wrestler's root a foot's length behind his
 * line. The drive steps the pair back through `DRIVE`, enough to carry the
 * receiver's back foot past the straw from the centre. The belt grip holds the
 * mawashi where it wraps the hips (the partner's hip regions). The crouch,
 * charge and drive shares and depths are provisional staging values.
 */

/**
 * One role's support keys: the shikiri crouch on both feet and fists, the
 * tachiai's two steps into contact, the drive's alternating steps or the
 * throw's fall, and the finish.
 *
 * The tachiai brings the pair to the trunks' contact: each wrestler's chest
 * stands ahead of his hips by his trunk's lean at the charge's pitch and half
 * his chest's depth, and the two chests meet. The heads pass on one side,
 * each wrestler stepping to his own left by his head's radius, so two leaning
 * heads do not meet head on (the belt clinch's head beside the other's, as
 * the staged judo pair's marks are staggered): head on, the heads overlapped
 * 59 mm while the belt still lay 16 mm beyond the arm.
 * Parameter p: The scene.
 * Parameter end: The scene's length, seconds.
 * Parameter body: The performer's body.
 * Parameter partner: The partner's body.
 * Parameter pitch: The trunk's pitch at the tachiai, degrees: the charge pose's
 * own when absent, the pitch the support fit takes at the tachiai on a
 * second reading (`grapple.plan`).
 * Returns: The timed support keys.
 */
export function keys(
  p: IGrappleSumoParams,
  end: number,
  body: IAutoMovieMotionHumanBody,
  partner: IAutoMovieMotionHumanBody,
  pitch: number = GRAPPLE_SUMO_CHARGE.pitch,
): readonly IAutoMovieMotionHumanSupport.IStance[] {
  const stature: number = body.measure.stature;
  const receiver: boolean = p.role === "receiver";
  const complete: boolean = p.outcome !== "denied";
  const foot: number = 0.15 * stature;
  const width: number = 0.14 * stature;
  // The charge closes the gap from the lines, each root a foot's length
  // behind its line, to the trunks' contact, half each.
  const start: number = GRAPPLE_SUMO_LINES + 0.15 * (stature + partner.measure.stature);
  const chest: ReturnType<typeof grappleFrontPrepareChest> =
    grappleFrontPrepareChest(body);
  const partnerChest: ReturnType<typeof grappleFrontPrepareChest> =
    grappleFrontPrepareChest(partner);
  const charge: number = Math.max(
    0,
    (start - chest(pitch) - partnerChest(pitch)) / 2,
  );
  // The heads pass on the wrestler's own left.
  const aside: number = body.measure.headRadius;
  // A foot's target is its ball, which lies ahead of the ankle the root
  // stands over.
  const ball: number =
    body.rest[AutoMovieEngineBoneIndex.leftToes]!.z -
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z;
  function at(
    side: AutoMovieHumanSide,
    z: number,
    step: boolean = true,
  ): IAutoMovieMotionHumanSupport.IContact {
    return {
      part: side === "left" ? "leftFoot" : "rightFoot",
      kind: "bear",
      ...(step
        ? {
            step: true,
            target: {
              kind: "point",
              at: {
                x: (side === "left" ? width : -width) + aside,
                y: 0,
                z: z + ball,
              },
              frame: "performer",
            },
          }
        : {}),
    };
  }
  const fists: readonly IAutoMovieMotionHumanSupport.IContact[] = (
    ["left", "right"] as const
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanSupport.IContact => ({
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "bear",
      target: {
        kind: "point",
        at: {
          x: side === "left" ? 0.5 * width : -0.5 * width,
          y: 0,
          z: foot,
        },
        frame: "performer",
      },
    }),
  );
  // The charge is two steps, the lead foot then the trail foot, a foot's
  // length apart about the charge: the root stands over its feet, so a lead
  // step alone, the trail foot left on the line, carried the root half the
  // charge and left the pair a third of a metre short of contact. A key's
  // stepping feet leave the floor together (`supportStep`), so each foot
  // steps on a key of its own. A foot that has stepped is restated on its
  // place in every later key: a contact keeps its place only when it is the
  // same contact as the stance before's (`supportContact`), and a foot
  // left to bear without its place was set down again by the fit, the lead
  // foot drawn 0.15 m back under the body at the tachiai.
  // The lead foot steps at the charge, the trail foot at the tachiai; each
  // stays where it stepped until it steps again.
  const lead: number = charge + foot / 2;
  const trail: number = charge - foot / 2;
  const timed: IGrappleSumoTimed[] = [
    {
      ratio: GRAPPLE_SUMO_SHIKIRI,
      key: {
        event: "shikiri",
        contacts: [at("left", 0, false), at("right", 0, false), ...fists],
        prefer: GRAPPLE_SUMO_CROUCH,
      },
    },
    {
      ratio: (GRAPPLE_SUMO_SHIKIRI + GRAPPLE_SUMO_TACHIAI) / 2,
      key: {
        event: "charge",
        contacts: [at("left", lead), at("right", 0, false)],
        prefer: GRAPPLE_SUMO_CHARGE,
      },
    },
    {
      ratio: GRAPPLE_SUMO_TACHIAI,
      key: {
        event: "tachiai",
        contacts: [at("left", lead), at("right", trail)],
        prefer: GRAPPLE_SUMO_CHARGE,
      },
    },
  ];

  if (p.kind === "uwateNage" && complete) {
    timed.push(
      {
        ratio: 0.6,
        key: receiver
          ? {
              event: "matTransfer",
              contacts: [{ part: "seat", kind: "bear" }],
              prefer: LIE_DOWN_POSES.sit,
              turn: 60,
            }
          : {
              event: "transfer",
              contacts: [at("right", charge), at("left", lead)],
              prefer: GRAPPLE_SUMO_CHARGE,
              turn: -60,
            },
      },
      {
        ratio: GRAPPLE_SUMO_FINISH,
        key: receiver
          ? {
              event: "thrown",
              contacts: [{ part: "back", kind: "bear" }],
              prefer: LIE_DOWN_POSES.supine,
              turn: 90,
            }
          : {
              event: "thrown",
              contacts: [at("left", lead), at("right", charge)],
              prefer: GRAPPLE_SUMO_CHARGE,
              turn: -60,
            },
      },
    );
  } else {
    // The drive: alternate steps, the receiver back, the initiator after.
    const count: number = complete ? Math.ceil(GRAPPLE_SUMO_DRIVE / GRAPPLE_SUMO_STEP) : 1;
    const travel: number = complete ? GRAPPLE_SUMO_DRIVE : 0;
    const place = (k: number): number =>
      charge + ((receiver ? -1 : 1) * (travel * k)) / count;
    for (let k: number = 1; k <= count; ++k) {
      const side: AutoMovieHumanSide =
        (k % 2 === 1) === receiver ? "right" : "left";
      // The foot that stays bears where it last stepped: its place in the
      // step before, or where it stepped into the tachiai.
      timed.push({
        ratio: GRAPPLE_SUMO_TACHIAI + ((GRAPPLE_SUMO_FINISH - GRAPPLE_SUMO_TACHIAI) * k) / count,
        key: {
          event:
            k === count ? (complete ? "pushedOut" : "held") : `drive.${k}`,
          contacts: [
            at(side, place(k)),
            at(
              side === "left" ? "right" : "left",
              k === 1 ? (side === "left" ? trail : lead) : place(k - 1),
            ),
          ],
          prefer: GRAPPLE_SUMO_CHARGE,
        },
      });
    }
  }
  const thrown: boolean = p.kind === "uwateNage" && complete && receiver;
  timed.push({
    ratio: 1,
    key: thrown
      ? {
          event: "recoveredOnMat",
          contacts: [{ part: "back", kind: "bear" }],
          prefer: LIE_DOWN_POSES.supine,
          turn: 90,
        }
      : {
          event: "recovered",
          contacts: [
            { part: "leftFoot", kind: "bear" },
            { part: "rightFoot", kind: "bear" },
          ],
          prefer: GET_UP_POSES.stood,
        },
  });
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  let before: number = 0;
  for (const { key, ratio } of timed) {
    stances.push({ ...key, duration: end * (ratio - before) });
    before = ratio;
  }
  return stances;
}
