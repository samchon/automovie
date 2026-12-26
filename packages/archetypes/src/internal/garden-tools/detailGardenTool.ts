import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];
type Inward = readonly (readonly [x: number, y: number])[];

const quantityOf = quantity<Dimension>;

/** The turned handle of a trowel, the ground blades and soft grips of shears, and the leaves of a plant. */
export function detailGardenTool(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypeGardenTool.Affordance, Dimension>,
  params: AutoMovieArchetypeGardenTool.IParams,
): Drawings {
  if (params.kind === "handTrowel") return [trowelHandle({ ...GARDEN_TOOLS_FORMS.handTrowel, ...params.form })];
  if (params.kind === "nurseryPot") return [];
  if (params.kind !== "pruningShears") {
    const { leaf, whorls } = { ...GARDEN_TOOLS_FORMS.seedlingPlug, ...params.form };
    // The corners go round from the foot along one side to the tip and back along the other.
    const side = (toward: 1 | -1): Inward => leaf.map((_, index) => index === 0 ? [0, 0.6 * toward] : [0, toward]);
    const inward: Inward = [...side(1), [-1, 0], ...side(-1)];
    return whorls.flatMap(({ size }, whorl) =>
      worked(parts, new RegExp(`^leaf-${whorl}$`), inward, "leafWidth", [[0, 0.03], [0.5, 0], [1, 0.03]])
        .map(({ part, form }) => ({
          part,
          form: Sketch.group<Dimension>([{ form: form as IDetailForm.Body<Dimension>["form"] }, { form: midrib(size) }]),
        })));
  }
  const form = { ...GARDEN_TOOLS_FORMS.pruningShears, ...params.form };
  const shank: Inward = [[0, 0], [0, 0]];
  // The two blades are flat where they pass each other and ground on their outer sides.
  const cutting: Inward = [
    ...shank, ...form.edge.map(() => [0, 1] as const), [-0.4, 0.4],
    ...form.spine.map((_, index): Inward[number] => index === form.spine.length - 1 ? [0, 0] : [0, -0.5]), ...shank,
  ];
  const middle = Math.floor(form.hook.length / 2);
  const holding: Inward = [
    ...shank,
    ...form.hook.map((_, index): Inward[number] =>
      index === 0 || index === form.hook.length - 1 ? [0, 0] : index < middle ? [0, 0.6] : index === middle ? [-0.4, 0] : [0, -1]),
    ...shank,
  ];
  return [
    ...worked(parts, /^upperBlade$/, cutting, "bladeThickness", [[0, 0], [0.4, 0], [1, 0.5]]),
    ...worked(parts, /^lowerBlade$/, holding, "bladeThickness", [[0, 0.5], [0.6, 0], [1, 0]]),
    ...([["lowerGrip", 1], ["upperGrip", -1]] as const).map(([part, side]) => ({ part, form: softGrip(form, side) })),
  ];
}

/** The rib of a leaf from its foot toward its tip, thicker than the leaf. */
function midrib(size: number): IDetailForm.Body<Dimension>["form"] {
  const [length, width] = [quantityOf("leafLength"), quantityOf("leafWidth")];
  return Sketch.sweep<Dimension>({
    correspondence: "parameter",
    spine: {
      points: [0.01, 0.94].map((along) => ({ x: scaled(along * size, length), y: 0, z: 0 })),
      normal: { x: 0, y: 1, z: 0 },
    },
    stations: ([[0, 0.045], [0.5, 0.034], [1, 0.012]] as const).map(([at, radius]) => {
      const reach = scaled(radius, width);
      return {
        at,
        section: {
          type: "superellipse" as const, right: reach, left: reach, up: reach, down: reach,
          exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
        },
      };
    }),
  }) as IDetailForm.Body<Dimension>["form"];
}

/** The same work on the edges of every part that a name matches. */
function worked(
  parts: IAutoMovieModelDeclaration<string, Dimension>["parts"],
  name: RegExp,
  inward: Inward,
  unit: Dimension,
  edge: Parameters<typeof extrudedForm>[3],
): Drawings {
  return parts.flatMap((part) => {
    const form = name.test(part.id) ? extrudedForm<Dimension>(part, inward, quantityOf(unit), edge) : undefined;
    return form ? [{ part: part.id, form }] : [];
  });
}

/** A handle turned to its own swell, with a round butt and a collar at the neck. */
function trowelHandle({ handle }: AutoMovieArchetypeGardenTool.IHandTrowelForm): Drawings[number] {
  const [length, across] = [quantityOf("handleLength"), quantityOf("handleDiameter")];
  const [first, last] = [handle[0]!.size, handle.at(-1)!.size];
  const turned = turnedForm([
    [0, 0], [0.5 * first, 0, 0.1], [0.87 * first, 0, 0.36], [first, 0.06],
    ...handle.slice(1, -1).map(({ along, size }) => [size, along] as const),
    [last, 0.88], [0.86 * last, 0.89], [0.86 * last, 0.91], [last, 0.92], [last, 0.98], [0.7 * last, 1],
  ]);
  return {
    part: "handle",
    form: Sketch.group<Dimension>([{
      form: turned<Dimension>({ size: { x: across, y: length, z: across } }) as IDetailForm.Body<Dimension>["form"],
      offset: { y: scaled(0.5, across), z: scaled(0.5, length) },
      turn: { x: 90 },
    }]),
  };
}

/** One grip along its own bow, a rounded bar whose two ends close softly. */
function softGrip(
  { grip }: AutoMovieArchetypeGardenTool.IPruningShearsForm,
  side: 1 | -1,
): Drawings[number]["form"] {
  const [length, width, thickness] = [quantityOf("gripLength"), quantityOf("handleWidth"), quantityOf("handleThickness")];
  const tang = sum(quantityOf("handleLength"), scaled(-1, length));
  const middle = scaled(0.5 * Math.max(...grip.map(({ size }) => size)), thickness);
  const [butt, front] = [grip[0]!, grip.at(-1)!];
  return Sketch.sweep<Dimension>({
    correspondence: "parameter",
    spine: {
      points: [sum(tang, length), tang].map((back) => ({ x: 0, y: 0, z: scaled(-1, back) })),
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: [
      { ...butt, size: 0.6 * butt.size }, { ...butt, back: 0.985, size: 0.9 * butt.size }, { ...butt, back: 0.96 },
      ...grip.slice(1, -1),
      { ...front, back: 0.04 }, { ...front, back: 0.015, size: 0.9 * front.size }, { ...front, size: 0.6 * front.size },
    ].map(({ back, size, out }) => ({
      at: 1 - back,
      section: {
        type: "superellipse" as const,
        right: scaled(0.5 * size, width),
        left: scaled(0.5 * size, width),
        up: scaled(0.5 * size, thickness),
        down: scaled(0.5 * size, thickness),
        exponents: { upperRight: 2.4, upperLeft: 2.4, lowerLeft: 2.4, lowerRight: 2.4 },
        centre: { x: scaled(side * out, quantityOf("handleSpread")), y: middle },
      },
    })),
  });
}
