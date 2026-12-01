import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type StationeryDraw } from "./internal/StationeryDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStationery } from "./AutoMovieArchetypeStationery";

/** Constructs a closed book with independently moving cover and leaf. */
export namespace AutoMovieArchetypeBook {
  /**
   * Build a closed book resting on its back at model Y zero.
   *
   * The spine grip stays at `-X`. The `hinge` carries the front cover's face
   * and edge, and `page` carries a separate leaf and its edge grip. Both
   * controls have 180 degrees of authored travel.
   *
   * @param params Optional ID and finite dimensions in the book bands. The ID
   *   defaults to `stationery`.
   * @param seed Numeric seed for omitted dimensions. Without it the book is
   *   0.133 by 0.206 metres and 0.024 metres thick.
   * @returns The book and its local fixed and moving contact frames.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      StationeryDraw.IParams,
      "id" | "width" | "length" | "thickness" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBook.Affordance,
    AutoMovieArchetypeBook.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof StationeryDraw.prepare<AutoMovieArchetypeBook.Affordance>
    > = StationeryDraw.prepare<AutoMovieArchetypeBook.Affordance>(
      "book",
      params,
      seed,
    );
    const width: number = d.width!;
    const length: number = d.length!;
    const thick: number = d.thickness!;

    // Give one leaf a layer of the closed book's existing thickness.
    const pageThickness: number =
      AutoMovieArchetypeStationery.BANDS.paper.thickness!.minimum;
    const pageHeight: number = (thick + pageThickness) / 2;
    builder.box(
      "back",
      AutoMovieEngineVector3.create(width, thick / 2, length),
      AutoMovieEngineVector3.create(0, thick / 4, 0),
      { color: "#7a3b2e" },
    );
    builder.box(
      "front",
      AutoMovieEngineVector3.create(width, thick / 2 - pageThickness, length),
      AutoMovieEngineVector3.create(0, (3 * thick) / 4 + pageThickness / 2, 0),
      { color: "#8d4636" },
    );
    builder.box(
      "leaf",
      AutoMovieEngineVector3.create(width, pageThickness, length),
      AutoMovieEngineVector3.create(0, pageHeight, 0),
      { color: "#f4f2ec" },
    );
    builder.affordance({
      id: "hinge",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-width / 2, thick / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      travel: 180,
      parts: ["front"],
    });
    builder.affordance({
      id: "page",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-width / 2, pageHeight, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      travel: 180,
      parts: ["leaf"],
    });
    builder.affordance({
      id: "page-edge",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(width / 2, pageHeight, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: pageThickness,
      rides: "page",
    });

    // The closed book is held by its spine, the `-X` edge the hinge lies on, which stays where it is when the book opens.
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-width / 2, thick / 2, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: thick,
      length,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, thick, 0),
      ),
      extent: null,
      width,
      depth: length,
      rides: "hinge",
    });
    builder.affordance({
      id: "edge",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          width / 2,
          (3 * thick) / 4 + pageThickness / 2,
          0,
        ),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      length,
      rides: "hinge",
    });
    return builder.build(d.mass!);
  }

  /**
   * Fixed spine `grip`, front-cover `hinge` with `face` and `edge`, and
   * separate leaf `page` with `page-edge`.
   */
  export type Affordance =
    | "edge"
    | "face"
    | "grip"
    | "hinge"
    | "page"
    | "page-edge";

  /**
   * Closed width across X, length along Z and thickness along Y in metres. Mass
   * is in kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";
}
