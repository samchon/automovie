import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeShowcase as Showcase } from "../../../models/furniture/AutoMovieArchetypeShowcase";
import { builtCount } from "../../authored-measures/builtCount";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { catalogued } from "../mechanism/catalogued";
import { cornerCopies } from "../mechanism/cornerCopies";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

/** Declare a glass display case whose two rear panes slide past each other for the clerk. */
export function declareShowcasePart(params: Showcase.IPartParams = {}): IAutoMoviePartAssembly {
  const { model, shelves: asked = 2, mass, drawings, ...stated } = params;
  const shelves: number = builtCount(asked, 0);
  const { mass: usual, length: long } = catalogued(Showcase.MODELS, model);
  const size = sized<Exclude<Showcase.Dimension, "mass">>(
    { ...Showcase.REFERENCE, length: long },
    stated,
  );
  const { length, height, depth, base, post, glass, slotHeight, slotWidth } = size;
  const x: PartMeasure = times(0.5, length);
  const z: PartMeasure = times(0.5, depth);
  const lid: PartMeasure = minus(height, glass);
  const side: PartMeasure = minus(x, post);
  const tall: PartMeasure = minus(lid, base);
  const pane: PartMeasure = plus(side, times(0.5, size.overlap));
  const travel: PartMeasure = minus(side, times(0.5, size.overlap));
  const middle: PartMeasure = plus(base, times(0.5, tall));

  const boards: Record<string, IPartSolid> = {};
  const sites: Record<string, IPartContact> = {
    top: padContact([length, depth], [0, height, 0], facing("+y")),
    edge: edgeContact(length, [0, height, z], facing("+y")),
    inside: padContact([times(2, side), minus(depth, times(2, post))], [0, base, 0], facing("+y")),
  };
  const fore: PartMeasure = minus(z, glass);
  for (let shelf = 1; shelf <= shelves; ++shelf) {
    const at: PartPoint = [
      0,
      plus(base, times(shelf / (shelves + 1), tall)),
      minus(fore, times(0.5, size.shelfDepth)),
    ];
    boards[`shelf${shelf}`] = boxSolid(
      "glass",
      [times(2, side), glass, size.shelfDepth],
      at,
      heft(7),
    );
    sites[`shelf${shelf}`] = padContact(
      [times(2, side), size.shelfDepth],
      [0, plus(at[1], times(0.5, glass)), at[2]],
      facing("+y"),
    );
  }

  const doors: Record<string, IPartMember> = {};
  for (const [name, sign, rear] of [
    ["left", 1, times(-1, z)],
    ["right", -1, plus(times(-1, z), plus(glass, size.trackGap))],
  ] as const) {
    // Four strips leave the finger slot open between them.
    const outer: PartMeasure = side;
    const inner: PartMeasure = minus(side, pane);
    const far: PartMeasure = minus(outer, size.slotInset);
    const near: PartMeasure = minus(far, slotWidth);
    const sill: PartMeasure = minus(middle, times(0.5, slotHeight));
    const lintel: PartMeasure = plus(middle, times(0.5, slotHeight));
    const strip = (
      from: PartMeasure,
      to: PartMeasure,
      low: PartMeasure,
      high: PartMeasure,
      kg: number,
    ): IPartSolid =>
      blockSolid(
        "glass",
        [sign === 1 ? from : times(-1, to), low, rear],
        [sign === 1 ? to : times(-1, from), high, plus(rear, glass)],
        heft(kg),
      );
    const slot: PartPoint = [
      times(sign, times(0.5, plus(near, far))),
      middle,
      plus(rear, times(0.5, glass)),
    ];
    doors[`${name}Door`] = {
      joint: {
        type: "slide",
        at: slot,
        turn: facing(sign === 1 ? "-x" : "+x"),
        range: [0, travel],
      },
      solids: {
        pane: strip(inner, near, base, lid, 7),
        stile: strip(far, outer, base, lid, 0.4),
        below: strip(near, far, base, sill, 0.1),
        above: strip(near, far, lintel, lid, 0.1),
      },
      sites: { [`${name}Pull`]: ledgeContact(slotHeight, glass, slot, facing("-z", "+y")) },
    };
  }
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          base: blockSolid("birch", [times(-1, x), 0, times(-1, z)], [x, base, z], heft(30)),
          post: boxSolid("aluminium", [post, tall, post], [0, 0, 0], {
            copies: cornerCopies(
              minus(x, times(0.5, post)),
              minus(z, times(0.5, post)),
              middle,
            ),
            ...heft(1.3),
          }),
          top: blockSolid("glass", [times(-1, x), lid, times(-1, z)], [x, height, z], heft(10)),
          front: blockSolid("glass", [times(-1, side), base, fore], [side, lid, z], heft(15)),
          endLeft: blockSolid(
            "glass",
            [minus(x, glass), base, minus(post, z)],
            [x, lid, minus(z, post)],
            heft(6),
          ),
          endRight: blockSolid(
            "glass",
            [times(-1, x), base, minus(post, z)],
            [minus(glass, x), lid, minus(z, post)],
            heft(6),
          ),
          ...boards,
        },
        sites,
      },
      ...doors,
    },
    pairs: [
      ["leftDoor", "rightDoor"],
      ["leftPull", "rightPull"],
    ],
    totalKg: mass ?? usual,
    drawings,
    counts: { shelves: { count: asked, least: 0, reason: "A case can show goods on its base." } },
  });
}
