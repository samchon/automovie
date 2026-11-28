import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCart } from "../AutoMovieArchetypeCart";
import { CartRecipe } from "./CartRecipe";
import { CartWheel } from "./CartWheel";

/*
 * The artillery limber among the drawn carriers, on one axle with its pole
 * ahead and its pintle behind, kept apart from `CartDrawn` so each file stays
 * within its size.
 */
export namespace CartLimber {
  /*
   * An artillery limber: a frame on the axle carrying the ammunition chest, a
   * pole ahead and the pintle hook behind.
   * Parameter builder: The carrier under construction.
   * Parameter d: The drawn dimensions.
   */
  export function build(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCart.Affordance,
      AutoMovieArchetypeCart.Dimension
    >,
    d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
  ): void {
    const v: typeof AutoMovieEngineVector3.create =
      AutoMovieEngineVector3.create;
    const radius: number = d.wheelDiameter! / 2;
    const rear: number = -CartRecipe.LIMBER.rear;
    const front: number = rear + d.length!;
    const tip: number = front + d.poleLength!;
    const chest: typeof AutoMovieArchetypeCart.LIMBER.chest =
      CartRecipe.LIMBER.chest;
    const board: number = CartRecipe.LIMBER.board;
    const width: number = chest.width + 2 * board;
    const across: number = chest.length + 2 * board;
    const base: number = radius + 0.08;
    const lid: number = base + chest.depth + 2 * board;
    builder.box(
      "frame",
      v(0.5, 0.08, d.length!),
      v(0, radius + 0.04, (rear + front) / 2),
      { color: WOOD },
    );
    builder.box(
      "chest",
      v(across, lid - base - board, width),
      v(0, (base + lid - board) / 2, 0),
      { color: BODY },
    );
    builder.box(
      "chest-lid",
      v(across, board, width),
      v(0, lid - board / 2, 0),
      { color: BODY, density: 0.5 },
    );
    builder.affordance({
      id: "chest",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        v(0, lid, -width / 2),
        v(-1, 0, 0),
        v(0, 1, 0),
      ),
      extent: null,
      travel: 90,
      parts: ["chest-lid"],
    });
    builder.affordance({
      id: "seat",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.upright(v(0, lid, width / 2)),
      extent: null,
      depth: width,
      width: across,
    });
    builder.rod(
      "pole",
      0.04,
      v(0, radius + 0.04, front),
      v(0, radius + 0.04, tip),
      { color: WOOD },
    );
    builder.affordance({
      id: "coupling",
      kind: "hook",
      frame: AutoMovieArchetypeFrame.upright(v(0, radius + 0.04, tip)),
      extent: null,
    });
    const pintle: number = CartRecipe.LIMBER.pintle;
    builder.rod("pintle", 0.02, v(0, pintle, rear), v(0, pintle, rear - 0.1), {
      color: METAL,
    });
    builder.affordance({
      id: "pintle",
      kind: "hook",
      frame: AutoMovieArchetypeFrame.upright(v(0, pintle, rear - 0.08)),
      extent: null,
    });
    CartWheel.pair(builder, {
      track: d.track!,
      radius,
      spokes: 12,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
    });
  }
}

/*
 * The body's paint.
 */
const BODY: string = "#2f4f3f";

/*
 * Bare wood.
 */
const WOOD: string = "#8b6a43";

/*
 * Iron.
 */
const METAL: string = "#55595f";
