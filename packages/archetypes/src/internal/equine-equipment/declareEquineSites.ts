import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";

/**
 * The places on an equid's own body that a handler touches and another equid
 * aims at, under any tack.
 */
export function declareEquineSites({
  d,
  body,
  side: flank,
  axis,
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
              part: null,
              offset: { x: sign * flank, y: axis },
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
      { id: "saddle", kind: "socket", at: { part: null } },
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
            aperture: 2 * body.bones.pastern * d.withersHeight,
          }) as const,
      ),
      aim("aimNeck", "neck", 0.5),
      aim("aimHead", "head", 0.4),
      aim("aimShoulder", "trunk", 0.85),
      aim("aimBarrel", "trunk", 0.5),
      aim("aimHindquarters", "hindquarters", 0.5),
    ],
  };
}
