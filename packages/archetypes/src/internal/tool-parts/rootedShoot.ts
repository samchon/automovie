import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Moist potting soil and a green plant, estimates. The nearest contact material is a soft one. */
const SOIL = { matter: "foam", kgPerM3: 1000 } as const;
const PLANT = { matter: "foam", kgPerM3: 900 } as const;

/** The leaves in opposite pairs from the lower to the upper one, all estimates. */
const LEAVES = [
  { name: "leafLeft", axis: "x", side: 1, up: 0.7, share: 1 },
  { name: "leafRight", axis: "x", side: -1, up: 0.7, share: 1 },
  { name: "leafFront", axis: "z", side: 1, up: 0.95, share: 0.75 },
  { name: "leafBack", axis: "z", side: -1, up: 0.95, share: 0.75 },
] as const;

/**
 * A young plant in its root ball, with the places on its soil and on its stem below the leaves.
 *
 * @param soil The root ball's lower and upper end and its radii there, metres.
 * @param size The sizes of the stem and of the largest leaves, metres.
 * @param form The outline of a leaf, its rise and the held share of the stem.
 */
export function rootedShoot(
  soil: Readonly<Record<"floor" | "top" | "bottomRadius" | "topRadius", Measure>>,
  size: Readonly<
    Record<"stemHeight" | "stemDiameter" | "leafLength" | "leafWidth", Measure>
  >,
  form: AutoMovieArchetypeGardenTool.IForms["seedlingPlug"],
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const { stemHeight, stemDiameter } = size;
  const radius: Measure = scaled<string>(0.5, stemDiameter);
  const held: Measure = scaled<string>(form.hold, stemHeight);
  const pieces: Record<string, IObjectPart.IPiece> = {
    rootball: turnedPiece(
      [
        { y: soil.floor, radius: soil.bottomRadius },
        { y: soil.top, radius: soil.topRadius },
      ],
      SOIL,
    ),
    stem: rodPiece(radius, stemHeight, {
      ...PLANT,
      at: [0, sum<string>(soil.top, scaled<string>(0.5, stemHeight)), 0],
    }),
  };
  for (const { name, axis, side, up, share } of LEAVES)
    pieces[name] = leafOf({
      form,
      axis,
      side,
      foot: sum<string>(soil.top, scaled<string>(up, stemHeight)),
      from: radius,
      length: scaled<string>(share, size.leafLength),
      width: scaled<string>(share, size.leafWidth),
    });
  return {
    pieces,
    sites: {
      stem: bodyGrip(
        [0, sum<string>(soil.top, scaled<string>(0.5, held)), 0],
        "y-z",
        held,
        radius,
        { matter: PLANT.matter },
      ),
      rootball: {
        at: [0, soil.top, 0],
        surface: { type: "round", radius: soil.topRadius },
        matter: SOIL.matter,
      },
    },
  };
}

/** A pointed leaf that rises outward from the stem along one side of `axis`. */
function leafOf(leaf: {
  readonly form: AutoMovieArchetypeGardenTool.IForms["seedlingPlug"];
  readonly axis: "x" | "z";
  readonly side: 1 | -1;

  /** Height of its foot. */
  readonly foot: Measure;

  /** Distance of its foot from the stem's axis. */
  readonly from: Measure;
  readonly length: Measure;
  readonly width: Measure;
}): IObjectPart.IPiece {
  const { form, axis, side, foot, from, length, width } = leaf;
  const thickness: Measure = scaled<string>(form.leafThickness, width);
  const rise: Measure = { function: "atan", of: form.leafRise };
  const reach: Measure = scaled<string>(
    side,
    sum<string>(from, {
      operator: "*",
      left: scaled<string>(0.5, length),
      right: { function: "cos", of: rise },
    }),
  );
  const height: Measure = sum<string>(foot, {
    operator: "*",
    left: scaled<string>(0.5, length),
    right: { function: "sin", of: rise },
  });
  const knot = (along: number, across: number): Sketch.ISection["outline"][number] => {
    const out: Measure = scaled<string>(side * (along - 0.5), length);
    const aside: Measure = scaled<string>(across, width);
    return { point: axis === "z" ? [aside, out] : [out, aside], corner: true };
  };
  const outline = [
    ...form.leaf.map(({ along, across }) => knot(along, across)),
    knot(1, 0),
    ...[...form.leaf].reverse().map(({ along, across }) => knot(along, -across)),
  ];
  // Seen from above, only one of the two axes keeps the sense in which the outline runs.
  const turned = (axis === "z") === (side === 1) ? outline : outline.reverse();
  return {
    // The box stands for the pointed leaf.
    ...boxPiece(axis === "z" ? [width, thickness, length] : [length, thickness, width], {
      ...PLANT,
      at: axis === "z" ? [0, height, reach] : [reach, height, 0],
      turn: tilted(axis === "z" ? "x" : "z", scaled<string>(axis === "z" ? -side : side, rise)),
    }),
    drawing: Sketch.loft<string>([
      Sketch.section<string>(scaled<string>(-0.5, thickness), turned),
      Sketch.section<string>(scaled<string>(0.5, thickness), turned),
    ]),
  };
}
