import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** Share of a stick's height that a stripe leaves bare above and below it. */
const BARE: number = 0.06;

/**
 * A slate standing on its lower edge under two striped sticks, the upper one
 * turning on a bolt at the `-X` end, where the two sticks meet.
 */
export function declareClapperboard(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  { sticks }: AutoMovieArchetypeProductionGear.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const stickHeight = quantity<Dimension>("stickHeight");
  const lowerTop = sum(height, stickHeight);
  const bevel = scaled(0.1, thickness);
  const stick = { x: width, y: stickHeight, z: thickness };
  /** Middle of each pale stripe, as a share of the stick from its middle. */
  const stripes: readonly number[] = Array.from(
    { length: sticks.stripes },
    (_, index) => (2 * index - sticks.stripes + 1) * sticks.stripe,
  );
  /** A stripe leaning one way on the lower stick and the other on the upper. */
  const stripe = (id: string, lean: 1 | -1) =>
    extrudedPart<Dimension>(
      id,
      ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([right, up]) => ({
        x: scaled<Dimension>(
          (right / 2) * sticks.stripe + lean * up * sticks.lean,
          width,
        ),
        y: scaled<Dimension>(up * (0.5 - BARE), stickHeight),
      })),
      scaled(1.05, thickness),
      "#e9e9ec",
    );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "clapperboard",
    name: "clapperboard",
    draw,
    stands: true,
    parts: [
      bevelledBlock(
        "slate",
        { x: width, y: height, z: thickness },
        bevel,
        "#17171a",
      ),
      bevelledBlock("lowerStick", stick, bevel, "#17171a"),
      bevelledBlock("clapStick", stick, bevel, "#17171a"),
      ...stripes.map((_, index) => stripe(`lowerStripe${index}`, 1)),
      ...stripes.map((_, index) => stripe(`clapStripe${index}`, -1)),
      roundPart(
        "hingeBolt",
        scaled(sticks.bolt / 2, stickHeight),
        scaled(1.3, thickness),
        "#b9bcc2",
      ),
    ],
    connections: [
      placeAt("slate", {}, { y: "min" }),
      placeAt("lowerStick", { y: height }, { y: "min" }),
      placeAt("clapStick", { y: lowerTop }, { y: "min" }),
      ...stripes.flatMap((share, index) => [
        placeAt<Dimension>(`lowerStripe${index}`, {
          x: scaled(share, width),
          y: sum(height, scaled(0.5, stickHeight)),
        }),
        placeAt<Dimension>(`clapStripe${index}`, {
          x: scaled(share, width),
          y: sum(lowerTop, scaled(0.5, stickHeight)),
        }),
      ]),
      placeAt(
        "hingeBolt",
        { x: scaled(-0.5, width), y: lowerTop },
        { y: "center" },
        { x: 90 },
      ),
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "lowerStick",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("clapTravel"),
        carries: [
          "clapStick",
          ...stripes.map((_, index) => `clapStripe${index}`),
        ],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "slateGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "slate",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: scaled(0.5, height),
      },
      {
        id: "stickGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "clapStick",
          align: { y: "max" },
          offset: { x: scaled(0.35, width) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "hinge",
        grip: "precision",
        aperture: thickness,
        length: scaled(0.25, width),
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
