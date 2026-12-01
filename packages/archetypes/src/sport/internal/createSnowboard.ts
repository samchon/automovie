import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSnowboard } from "../AutoMovieArchetypeSnowboard";

/*
 * A coarse snowboard with distinct binding sites and visible raised ends. The
 * nose is along -Z. The waist, length and stance width follow Burton's 154 cm
 * Custom Camber. Adjacent panels share section vertices. Tip widths, thickness
 * and rise are provisional. Bindings are simple contact pads.
 * https://www.burton.com/en-us/products/mens-burton-custom-camber-snowboard-106881
 * Parameter params: Optional scene id and mass in kilograms.
 * Parameter seed: Draws the mass if the author leaves it open.
 * Returns: A board with a deck, binding sites and both edge markers.
 */
export function createSnowboard(
  params: AutoMovieArchetypeSnowboard.IParams = {},
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypeSnowboard.Affordance, "mass"> {
  const draw: AutoMovieArchetypeDrawSession<"mass"> =
    new AutoMovieArchetypeDrawSession(
      "snowboard",
      { mass: "kg" },
      seed,
      params,
    );
  const { mass }: Record<"mass", number> = draw.dimensions({
    mass: AutoMovieArchetypeBand.of(
      "kg",
      2.8,
      3.8,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  });
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSnowboard.Affordance,
    "mass"
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: "snowboard",
    draw,
  });
  const profile: readonly (readonly [number, number, number])[] = [
    [-SIZE.length / 2, FORM.tip, FORM.rise],
    [-SIZE.length / 3, FORM.hip, 0],
    [0, SIZE.waist, 0],
    [SIZE.length / 3, FORM.hip, 0],
    [SIZE.length / 2, FORM.tip, FORM.rise],
  ];
  const rings: readonly IAutoMovieVector3[][] = profile.map(
    ([z, width, rise]: readonly [
      number,
      number,
      number,
    ]): IAutoMovieVector3[] => [
      AutoMovieEngineVector3.create(-width / 2, rise, z),
      AutoMovieEngineVector3.create(width / 2, rise, z),
      AutoMovieEngineVector3.create(-width / 2, rise + FORM.thickness, z),
      AutoMovieEngineVector3.create(width / 2, rise + FORM.thickness, z),
    ],
  );
  for (let i: number = 1; i < rings.length; ++i)
    builder.convex(`deck-${i}`, [...rings[i - 1]!, ...rings[i]!], undefined, {
      color: "#35999e",
    });
  builder.affordance({
    id: "deck",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, FORM.thickness, 0),
    ),
    extent: null,
    width: SIZE.waist,
    depth: (2 * SIZE.length) / 3,
  });
  const padHeight: number = 0.015;
  const padDepth: number = 0.12;
  for (const [id, sign] of [
    ["frontBinding", -1],
    ["rearBinding", 1],
  ] as const) {
    const z: number = (sign * SIZE.stance) / 2;
    builder.box(
      id,
      AutoMovieEngineVector3.create(SIZE.waist, padHeight, padDepth),
      AutoMovieEngineVector3.create(0, FORM.thickness + padHeight / 2, z),
      { color: "#25384a" },
    );
    builder.affordance({
      id,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, FORM.thickness + padHeight, z),
      ),
      extent: null,
      width: SIZE.waist,
      depth: padDepth,
    });
  }
  for (const [id, sign] of [
    ["leftEdge", 1],
    ["rightEdge", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create((sign * SIZE.waist) / 2, 0, 0),
      ),
      extent: null,
    });
  return builder.build(mass);
}

/*
 * Length, waist and binding spacing of the Burton Custom Camber 154, in metres.
 */
const SIZE: Readonly<ISize> = {
  length: 1.54,
  waist: 0.25,
  stance: 0.53,
};

/*
 * Provisional edge appearance, section thickness and tip rise, in metres.
 */
const FORM: Readonly<IForm> = {
  hip: 0.29,
  tip: 0.17,
  thickness: 0.012,
  rise: 0.046,
};

interface ISize {
  length: number;
  waist: number;
  stance: number;
}

interface IForm {
  hip: number;
  tip: number;
  thickness: number;
  rise: number;
}
