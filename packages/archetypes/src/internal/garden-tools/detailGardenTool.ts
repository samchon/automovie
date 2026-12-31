import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { shearGripHeight } from "./shearGripHeight";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

const quantityOf = quantity<Dimension>;

/** The turned handle of a trowel, or the soft grips of shears. */
export function detailGardenTool(
  params: AutoMovieArchetypeGardenTool.IParams,
): Drawings {
  if (params.kind === "handTrowel")
    return [trowelHandle({ ...GARDEN_TOOLS_FORMS.handTrowel, ...params.form })];
  if (params.kind !== "pruningShears") return [];
  const form = { ...GARDEN_TOOLS_FORMS.pruningShears, ...params.form };
  return ([["lowerGrip", 1], ["upperGrip", -1]] as const).map(
    ([part, side]) => ({ part, form: softGrip(form, side) }),
  );
}

/** A handle turned to its own swell, with a round butt and a collar at the neck. */
function trowelHandle(
  { handle }: AutoMovieArchetypeGardenTool.IHandTrowelForm,
): Drawings[number] {
  const [first, last] = [handle[0]!.size, handle.at(-1)!.size];
  return {
    part: "handle",
    form: {
      type: "finish",
      unit: "y",
      bodies: [{ form: { type: "turned", axis: "z", meridian: [
        [0, 0],
        [scaled<Dimension>(0.5, first), [0, 0.1]],
        [scaled<Dimension>(0.87, first), [0, 0.36]],
        [first, 0.06],
        ...handle.slice(1, -1).map(({ along, size }) => [size, along] as const),
        [last, 0.88],
        [scaled<Dimension>(0.86, last), 0.89],
        [scaled<Dimension>(0.86, last), 0.91],
        [last, 0.92],
        [last, 0.98],
        [scaled<Dimension>(0.7, last), 1],
      ] } }],
    },
  };
}

/** One grip along its own bow, a rounded bar whose two ends close softly. */
function softGrip(
  { grip }: AutoMovieArchetypeGardenTool.IPruningShearsForm,
  side: 1 | -1,
): Drawings[number]["form"] {
  const [length, width, thickness] = [
    quantityOf("gripLength"),
    quantityOf("handleWidth"),
    quantityOf("handleThickness"),
  ];
  const tang = sum(quantityOf("handleLength"), scaled(-1, length));
  const middle = shearGripHeight(grip);
  const [butt, front] = [grip[0]!, grip.at(-1)!];
  return AutoMovieArchetypeSketch.sweep<Dimension>({
    correspondence: "parameter",
    spine: {
      points: [sum(tang, length), tang].map((back) => ({ x: 0, y: 0, z: scaled(-1, back) })),
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: [
      { ...butt, size: scaled<Dimension>(0.6, butt.size) }, { ...butt, back: 0.985, size: scaled<Dimension>(0.9, butt.size) }, { ...butt, back: 0.96 },
      ...grip.slice(1, -1),
      { ...front, back: 0.04 }, { ...front, back: 0.015, size: scaled<Dimension>(0.9, front.size) }, { ...front, size: scaled<Dimension>(0.6, front.size) },
    ].map(({ back, size, out }) => ({
      at: difference<Dimension>(1, back),
      section: {
        type: "superellipse" as const,
        right: scaled(scaled<Dimension>(0.5, size), width),
        left: scaled(scaled<Dimension>(0.5, size), width),
        up: scaled(scaled<Dimension>(0.5, size), thickness),
        down: scaled(scaled<Dimension>(0.5, size), thickness),
        exponents: { upperRight: 2.4, upperLeft: 2.4, lowerLeft: 2.4, lowerRight: 2.4 },
        centre: { x: scaled(scaled<Dimension>(side, out), quantityOf("handleSpread")), y: middle },
      },
    })),
  });
}
