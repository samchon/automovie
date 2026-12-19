import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";

/**
 * The places on an equid's own body that a handler touches and another equid
 * aims at, under any tack.
 */
export function declareEquineSites({
  d,
  body,
}: IEquineTackProps): IEquineTackForm {
  const poll = { part: "head", align: { y: "min" } } as const;
  const aim = (
    id: "aimNeck" | "aimHead" | "aimShoulder" | "aimBarrel" | "aimHindquarters",
    part: AutoMovieArchetypeQuadrupedBody.Bone,
    at: number,
  ) =>
    ({
      id,
      kind: "surface",
      at: { part, station: { at } },
    }) as const;
  return {
    sites: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]) =>
          ({
            id: side === "left" ? "groomLeft" : "groomRight",
            kind: "surface",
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
        kind: "surface",
        at: {
          ...poll,
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      // A fitted halter's seat is laid on it, `+Y` along the head.
      { id: "headgear", kind: "socket", at: poll },
      // The top of the back where a saddle's middle lies, `+Y` out of the back.
      { id: "saddle", kind: "socket", at: placeEquineBack() },
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.map(
        (limb) =>
          ({
            id: `${limb}Hoof`,
            kind: "handle",
            symmetry: "round",
            at: {
              part: AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
              axes: "model",
              facing: {
                out: { x: limb.startsWith("left") ? 1 : -1, y: 0, z: 0 },
                along: "y",
              },
            },
            grip: "power",
            aperture: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 2, powers: { pastern: 1, withersHeight: 1 } }] },
              { pastern: body.bones.pastern, withersHeight: d.withersHeight },
            ),
          }) as const,
      ),
      {
        // The mare's udder, which the coarse body does not draw: 0.3 of the
        // trunk from its rear and 0.15 m below the barrel's underside.
        id: "udder",
        kind: "surface",
        at: {
          part: "trunk",
          cast: {
            from: { part: "trunk", station: { at: 0.3 } },
            toward: { x: 0, y: -1, z: 0 },
            stop: "exit",
          },
          ...UPRIGHT,
          offset: { y: -0.15 },
        },
      },
      aim("aimNeck", "neck", 0.5),
      aim("aimHead", "head", 0.4),
      aim("aimShoulder", "trunk", 0.85),
      aim("aimBarrel", "trunk", 0.5),
      aim("aimHindquarters", "hindquarters", 0.5),
    ],
  };
}
