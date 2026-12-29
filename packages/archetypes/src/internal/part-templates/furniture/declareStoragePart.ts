import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBookcase as Bookcase } from "../../../models/furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit as DrawerUnit } from "../../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet as HingedCabinet } from "../../../models/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeStorage as Storage } from "../../../models/furniture/AutoMovieArchetypeStorage";
import { builtCount } from "../../authored-measures/builtCount";
import { STORAGE_MODELS } from "../../storage-mechanisms/STORAGE_MODELS";
import type { IStatedCount } from "../IStatedCount";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { catalogued } from "../mechanism/catalogued";
import { cornerCopies } from "../mechanism/cornerCopies";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { heft } from "../mechanism/heft";
import { least } from "../mechanism/least";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { hungDoor } from "./hungDoor";
import { slidingDrawer } from "./slidingDrawer";

type Dimension = Exclude<Storage.Dimension, "mass">;

/** The figures of each named kind that its own family states, among them its empty mass. */
function usual(
  kind: Storage.Kind,
): Readonly<{ mass: number } & Partial<Record<Dimension, number>>> {
  switch (kind) {
    case "wardrobe":
    case "locker":
      return HingedCabinet.REFERENCE[kind];
    case "chest":
    case "filingCabinet":
      return DrawerUnit.REFERENCE[kind];
    case "bookcase":
      return Bookcase.REFERENCE;
  }
}

/** The named kind whose reference gives the open sizes of a piece of stated parts. */
function alike({ front, base }: Storage.IForm): Storage.Kind {
  if (front === "drawers") return "chest";
  if (front === "open") return "bookcase";
  return base === "legs" ? "locker" : "wardrobe";
}

/** Declare a hollow case on the floor, a base board or legs with doors, drawers or shelves. */
export function declareStoragePart(params: Storage.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "bookcase", form: own, model, mass, drawers, shelves, drawings, ...stated } =
    params;
  const form: Storage.IForm = own ?? Storage.FORMS[kind];
  const like: Storage.Kind = own === undefined ? kind : alike(own);
  const listed: Partial<Record<string, Readonly<Record<string, object>>>> = STORAGE_MODELS;
  const { mass: empty, ...figures } = usual(like);
  const size = sized<Dimension>(
    {
      ...Storage.REFERENCE.locker,
      ...Storage.REFERENCE.bookcase,
      ...Storage.REFERENCE[like],
      ...figures,
      ...catalogued(listed[like] ?? { only: {} }, model),
    },
    stated,
  );
  const { width, height, depth, panel, leaf } = size;
  const steel: boolean = form.matter === "steel";
  const material: IPartSolid["material"] = steel ? "steel" : "birch";
  const raised: boolean = form.base === "plinth";
  const foot: PartMeasure = form.base === "legs" ? size.legs : 0;
  const crown: PartMeasure = plus(foot, height);
  const x: PartMeasure = times(0.5, width);
  const rear: PartMeasure = times(-0.5, depth);
  const mouth: PartMeasure =
    form.front === "open" ? times(0.5, depth) : minus(times(0.5, depth), leaf);
  const inner: PartMeasure = minus(width, times(2, panel));
  const back: PartMeasure = plus(rear, panel);
  const below: PartMeasure = plus(foot, raised ? size.plinth : 0);
  /** The top of the lowest board. */
  const ground: PartMeasure = raised ? below : plus(foot, panel);
  const ceiling: PartMeasure = minus(crown, panel);

  const solids: Record<string, IPartSolid> = {
    ...caseSolids(
      material,
      [times(-1, x), foot, rear],
      [x, crown, mouth],
      panel,
      ["left", "right", "back", "roof"],
      heft(4),
    ),
    bottom: blockSolid(
      material,
      [times(-0.5, inner), foot, back],
      [times(0.5, inner), ground, mouth],
      heft(3),
    ),
  };
  if (form.base === "legs")
    solids.leg = boxSolid(material, [size.legWidth, foot, size.legWidth], [0, 0, 0], {
      copies: cornerCopies(
        minus(x, times(0.5, size.legWidth)),
        minus(times(0.5, depth), times(0.5, size.legWidth)),
        times(0.5, foot),
      ),
      ...heft(0.3),
    });

  const sites: Record<string, IPartContact> = {
    push: padContact([depth, crown], [x, times(0.5, crown), 0], facing("+x")),
    top: padContact([width, depth], [0, crown, 0], facing("+y")),
  };
  const shelf = (name: string, over: PartMeasure): void => {
    solids[name] = blockSolid(
      material,
      [times(-0.5, inner), minus(over, panel), back],
      [times(0.5, inner), over, mouth],
      heft(2),
    );
    sites[name] = padContact(
      [inner, minus(mouth, back)],
      [0, over, times(0.5, plus(back, mouth))],
      facing("+y"),
    );
  };
  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  const pairs: (readonly [string, string])[] = [];
  const counts: Record<string, IStatedCount> = {};

  if (form.front === "drawers") {
    const asked: number = drawers ?? form.drawers;
    const count: number = builtCount(asked, 1);
    counts.drawers = { count: asked, least: 1, reason: "A chest has a drawer." };
    const pitch: PartMeasure = times(1 / count, minus(crown, below));
    const slide: PartMeasure =
      stated.slideLength ??
      least(size.travel, minus(minus(mouth, back), size.rearGap));
    for (let bay = 1; bay <= count; ++bay) {
      const drawer = slidingDrawer(
        { ...size, slideLength: slide },
        {
          key: String(bay),
          material,
          middle: plus(below, times(bay - 0.5, pitch)),
          pitch,
          inner,
          back,
          mouth,
        },
      );
      Object.assign(solids, drawer.tracks);
      Object.assign(members, drawer.members);
      // The middle member comes out half as far and so keeps hold of both others.
      couplings.push(following(`slide${bay}`, `drawer${bay}`, 0.5));
    }
  } else {
    if (form.shelves === "hat") shelf("shelf1", plus(foot, size.shelfHeight));
    else {
      const asked: number = shelves ?? form.shelves;
      const count: number = builtCount(asked, 0);
      counts.shelves = { count: asked, least: 0, reason: "A case can be one space." };
      const room: PartMeasure = minus(ceiling, ground);
      for (let board = 1; board <= count; ++board)
        shelf(
          `shelf${board}`,
          raised
            ? plus(plus(ground, times((board - 1) / count, room)), panel)
            : plus(plus(ground, times(board / (count + 1), room)), times(0.5, panel)),
        );
    }
    if (form.front === "doors") {
      const both: boolean = form.hinges === "both";
      for (const side of both ? (["left", "right"] as const) : [form.hinges]) {
        const sign = side === "left" ? 1 : -1;
        members[both ? `${side}Door` : "door"] = hungDoor({
          sign,
          edge: times(sign, x),
          width: both ? x : width,
          low: below,
          high: crown,
          face: times(0.5, depth),
          leaf,
          material,
          swing: size.swing,
          pull: {
            name: both ? `${side}Pull` : "doorPull",
            height: size.pullHeight,
            inset: size.pullInset,
            length: size.pullLength,
            diameter: size.pullDiameter,
            clearance: size.pullClearance,
          },
          kg: 12,
        });
      }
      if (both) pairs.push(["leftDoor", "rightDoor"], ["leftPull", "rightPull"]);
    }
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    couplings,
    // A single door hinged on one jamb cannot open about the other jamb.
    ...(form.front === "doors" && form.hinges !== "both" ? {} : { pairs }),
    totalKg: mass ?? empty,
    drawings,
    counts,
  });
}
