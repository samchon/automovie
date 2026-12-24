import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { scaled } from "../authored-measures/scaled";
import { QUADRUPED_LIMB_PLACES } from "../quadruped-anatomy/QUADRUPED_LIMB_PLACES";
import { measureQuadruped } from "../quadruped-anatomy/measureQuadruped";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { EQUINE_AIMS } from "./EQUINE_AIMS";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";

import { placeEquineBack } from "./placeEquineBack";

/**
 * The places on an equid's own body that a handler touches and another equid
 * aims at, under any tack.
 */
export function declareEquineSites(
  d: AutoMovieArchetypeEquine.IBody,
): IEquineTackForm<AutoMovieArchetypeEquine.Affordance> {
  const poll = { part: "head", align: { y: "min" } } as const;
  const aims = { ...EQUINE_AIMS, ...d.aims };
  const aim = (
    id: keyof typeof EQUINE_AIMS,
    part: AutoMovieArchetypeQuadrupedBody.Bone,
  ) =>
    ({
      id,
      at: { part, station: { at: aims[id] } },
    }) as const;
  return {
    sites: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]) =>
          ({
            id: side === "left" ? "groomLeft" : "groomRight",
            at: {
              // The barrel's widest point on this side, midway along the trunk.
              part: "trunk",
              align: { x: sign > 0 ? "max" : "min", y: "center" },
              axes: "model",
              // A brush strokes backward along the coat.
              facing: {
                out: { x: sign, y: 0, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
          }) as const,
      ),
      {
        id: "poll",
        at: {
          ...poll,
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      // A fitted halter's seat is laid on it, `+Y` along the head.
      { id: "headgear", at: poll },
      // The top of the back where a saddle's middle lies, `+Y` out of the back.
      { id: "saddle", at: placeEquineBack(d.saddleBehind) },
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.map(
        (limb) =>
          ({
            id: `${limb}Hoof`,
            symmetry: "round",
            at: {
              part: AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
              axes: "model",
              facing: {
                out: { x: QUADRUPED_LIMB_PLACES[limb].across, y: 0, z: 0 },
                along: "y",
              },
            },
            aperture: scaled(2, measureQuadruped(d.body.bones.pastern, d.withersHeight)),
          }) as const,
      ),
      ...(d.udder ? [{
        id: "udder",
        at: {
          part: "trunk",
          cast: {
            from: { part: "trunk", station: { at: d.udder.station } },
            toward: { x: 0, y: -1, z: 0 },
            stop: "exit",
          },
          ...UPRIGHT,
          offset: { y: -d.udder.drop },
        },
      } as const] : []),
      aim("aimNeck", "neck"),
      aim("aimHead", "head"),
      aim("aimShoulder", "trunk"),
      aim("aimBarrel", "trunk"),
      aim("aimHindquarters", "hindquarters"),
    ],
  };
}
