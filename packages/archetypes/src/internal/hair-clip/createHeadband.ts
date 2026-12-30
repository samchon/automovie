import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bentByShare } from "../bending-parts/bentByShare";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { HAIR_CLIP_BUILDS } from "./HAIR_CLIP_BUILDS";
import { HAIR_CLIP_COLORS } from "./HAIR_CLIP_COLORS";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

/**
 * A springy arch standing on its two tips, open between them.
 *
 * With its `spread` stated the arch widens evenly from its top, by the channel
 * `spread`. Without it the arch is stiff.
 */
export function createHeadband(
  params: AutoMovieArchetypeHairClip.IHeadbandParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { spread, colors, build, ...sizes } = params;
  const { closing } = { ...HAIR_CLIP_BUILDS.headband, ...build };
  const painted = { ...HAIR_CLIP_COLORS, ...colors };
  /** The two ends, where the arch has closed in again below its widest place. */
  const tips = [
    { id: "leftTip", sign: 1, angle: scaled<never>(-1, closing) },
    { id: "rightTip", sign: -1, angle: sum<never>(180, closing) },
  ] as const;
  const thickness = quantity("thickness");
  const tube = scaled(0.5, thickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "headband",
    name: "headband",
    draw: {
      family: "hairClip",
      units: HAIR_CLIP_UNITS,
      seed,
      fixed: sizes,
      choices: { kind: { value: "headband", options: HAIR_CLIP_LIMITS } },
    },
    parts: [
      {
        id: "arch",
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: {
                x: sum(scaled(0.5, quantity("width")), tube),
                y: sum(quantity("height"), tube),
              },
              from: scaled<never>(-1, closing),
              to: sum<never>(180, closing),
            },
          ],
        },
        color: painted.band,
        surface: "plastic",
      },
    ],
    ...bentByShare<Dimension>({
      name: "spread",
      part: "arch",
      about: { x: 0, y: 0, z: 1 },
      sag: spread,
      length: scaled(2, quantity("height")),
      held: 0.5,
    }),
    stands: true,
    sites: touching([
      ...tips.map(
        ({ id, sign, angle }): Node<IAutoMovieModelSite<Affordance>> => ({
          id,
          symmetry: "round",
          at: {
            part: "arch",
            station: { arc: 0, angle },
            axes: "model",
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          aperture: thickness,
        }),
      ),
      {
        id: "wear",
        at: {
          part: "arch",
          station: { arc: 0, angle: 90 },
          axes: "model",
          offset: { y: scaled(-1, tube) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    // The links of a band that spreads have no names here, so no map can pair them.
    ...(spread === undefined
      ? { rig: { symmetries: sidesAlike([["leftTip", "rightTip"]]) } }
      : {}),
    physics: { mass: quantity("mass"), material: "plastic" },
  };
}
type Dimension = AutoMovieArchetypeHairClip.Dimension;
type Affordance = AutoMovieArchetypeHairClip.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
