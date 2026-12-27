import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** A six-sided nut whose flats lie inside the round it replaces. */
const HEXAGON: IDetailForm.Outline = [
  [1, 0],
  [0.5, 0.866],
  [-0.5, 0.866],
  [-1, 0],
  [-0.5, -0.866],
  [0.5, -0.866],
];

/** A thin leaf with a rib from its foot toward its tip, thicker than the leaf. */
const LEAF: IDetailForm.Dress = {
  type: "finish",
  // The rib is as thick as it is wide.
  unit: "y",
  bodies: [
    { form: workedEdge("z", [[0, 0.75], [0.5, 0], [1, 0.75]]) },
    { form: {
      type: "drawn",
      axis: "x",
      stations: ([[0.01, 0.09], [0.475, 0.068], [0.94, 0.024]] as const).map((
        [at, radius],
      ) =>
        ({ at, section: { type: "ellipse", half: [radius, [0, radius]] } })),
    } },
  ],
};

/** The blades, the bolt and the nut of a pair of shears, the leaves of a plant and the rolled rim of its pot. */
export const GARDEN_TOOL_DRESS: readonly IDetailForm.Row[] = [
  // The two blades are flat where they pass each other and ground on their outer sides.
  [/^upperBlade$/, workedEdge("z", [[0, 0], [0.4, 0], [1, 0.5]])],
  [/^lowerBlade$/, workedEdge("z", [[0, 0.5], [0.6, 0], [1, 0]])],
  [/^bolt$/, turnedForm([[1, 0], [1, 0.35], [0.94, 0.62], [0.76, 0.86], [0.42, 1], [0.34, 1], [0.34, 0.6], [0, 0.6]])],
  [/^nut$/, slabForm("y", HEXAGON, [[0, 0.88], [0.2, 1], [1, 1]])],
  [/^leaf-\d+$/, LEAF],
  // The band turns out over the wall and ends in a round lip.
  [/^rim$/, ringForm([
    [0.4, 0], [0.7, 0.02], [0.8, 0.08], [0.84, 0.72], [1, 0.78], [1, 0.94], [0.8, 1], [0.2, 1], [0, 0.94], [0, 0],
  ])],
];
