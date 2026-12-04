import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { TabletopStack } from "../internal/handheld-accessories/TabletopStack";

/** Constructs a flat red playing-card proxy with centered stacking sockets. */
export namespace AutoMovieArchetypePlayingCard {
  /**
   * Build one face-down paper card in the XZ plane with its long edge along Z.
   *
   * The red slab is 0.0635 by 0.0889 metres, 0.0003 metres thick. Its upper
   * precision pinch uses the slab thickness.
   *
   * @param params Optional scene ID, defaulting to `playingCard`.
   * @returns The paper card with a pinch and top and base stack sockets.
   */
  export function create(
    params: AutoMovieArchetypePlayingCard.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypePlayingCard.Affordance,
    AutoMovieArchetypePlayingCard.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePlayingCard.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "playingCard",
        { width: "m", length: "m", thickness: "m", mass: "kg" },
        undefined,
      );
    draw.derive("width", CARD.width);
    draw.derive("length", CARD.length);
    draw.derive("thickness", CARD.thickness);
    draw.derive("mass", CARD.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypePlayingCard.Affordance,
      AutoMovieArchetypePlayingCard.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "playingCard",
      name: "playing card",
      material: "paper",
      draw,
    });
    builder.box(
      "card",
      AutoMovieEngineVector3.create(CARD.width, CARD.thickness, CARD.length),
      AutoMovieEngineVector3.create(0, CARD.thickness / 2, 0),
      { color: "#b22a2a" },
    );
    TabletopStack.contacts(builder, CARD.thickness, CARD.thickness);
    return builder.build(CARD.mass);
  }

  /**
   * The affordance ids. The card lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the card's thickness, its `+Y` up; any turn about
   *   it is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another card's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another card stacks on.
   */
  export type Affordance = TabletopStack.Contact;

  /**
   * Width along X, length along Z and thickness along Y in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "width" | "length" | "thickness" | "mass";

  /** Optional scene ID for the fixed-size card. */
  export interface IParams {
    /** Scene object ID, defaulting to `playingCard`. */
    id?: string;
  }

  /** Fixed metric playing-card dimensions and estimated mass. */
  export interface ICard {
    /** Short-side width along X, 0.0635 metres. */
    width: number;

    /** Long-side length along Z, 0.0889 metres. */
    length: number;

    /** Estimated Y thickness of the card, 0.0003 metres. */
    thickness: number;

    /** Estimated whole card mass, 0.0018 kilograms. */
    mass: number;
  }
}

/*
 * A poker-size playing card: 3½ × 2½ in, Bicycle's poker deck listed as 88 × 63
 * mm (English Wikipedia, Standard 52-card deck, card-size table, read
 * 2026-11-21). The board's thickness and the card's mass are not read, so they
 * are provisional estimates.
 */
const CARD: Readonly<AutoMovieArchetypePlayingCard.ICard> = {
  width: 2.5 * 0.0254,
  length: 3.5 * 0.0254,
  thickness: 0.0003,
  mass: 0.0018,
};
