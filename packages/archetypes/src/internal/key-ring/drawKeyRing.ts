import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ringForm } from "../detail-forms/ringForm";
import { easedOutlines } from "../prop-detail/easedOutlines";

type Dimension = AutoMovieArchetypeKeyRing.Dimension;

/** Two flat turns of spring wire that lie on each other. */
const SPLIT = ringForm([
  [0.14, 0], [0.86, 0], [1, 0.08], [1, 0.42], [0.86, 0.49], [0.86, 0.51], [1, 0.58], [1, 0.92], [0.86, 1], [0.14, 1],
  [0, 0.92], [0, 0.58], [0.14, 0.51], [0.14, 0.49], [0, 0.42], [0, 0.08],
]);

/** The split ring, and the keys cut to their outlines with their edges broken. */
export function drawKeyRing(
  parts: IAutoMovieModelDeclaration<string, Dimension>["parts"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const ring = quantity<Dimension>("ringDiameter");
  const wire = quantity<Dimension>("wireDiameter");
  const across = sum<Dimension>(ring, wire);
  return [
    {
      part: "ring",
      form: SPLIT<Dimension>({
        size: { x: across, y: wire, z: across },
        bore: scaled(0.5, difference(ring, wire)),
      }),
    },
    ...easedOutlines<Dimension>(parts, /^key\d+(Bow|Blade)$/, [[0, 0.98], [0.2, 1], [0.8, 1], [1, 0.98]]),
  ];
}
