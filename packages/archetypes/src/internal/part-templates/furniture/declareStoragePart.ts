import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBookcase } from "../../../models/furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "../../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "../../../models/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeStorage } from "../../../models/furniture/AutoMovieArchetypeStorage";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import { STORAGE_MODELS } from "../../storage-mechanisms/STORAGE_MODELS";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { cornerCopies } from "../mechanism/cornerCopies";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { heft } from "../mechanism/heft";
import { least } from "../mechanism/least";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { hungDoor } from "./hungDoor";
import { slidingDrawer } from "./slidingDrawer";

type Dimension = Exclude<AutoMovieArchetypeStorage.Dimension, "mass">;

/** The figures of each named kind that its own family states, among them its empty mass. */
function usual(
  kind: AutoMovieArchetypeStorage.Kind,
): Readonly<{ mass: number } & Partial<Record<Dimension, number>>> {
  switch (kind) {
    case "wardrobe":
    case "locker":
      return AutoMovieArchetypeHingedCabinet.REFERENCE[kind];
    case "chest":
    case "filingCabinet":
      return AutoMovieArchetypeDrawerUnit.REFERENCE[kind];
    case "bookcase":
      return AutoMovieArchetypeBookcase.REFERENCE;
  }
}

/** The named kind whose reference gives the open sizes of a piece of stated parts. */
function alike({ front, base }: AutoMovieArchetypeStorage.IForm): AutoMovieArchetypeStorage.Kind {
  if (front === "drawers") return "chest";
  if (front === "open") return "bookcase";
  return base === "legs" ? "locker" : "wardrobe";
}

/** Declare a hollow case on the floor, a base board or legs with doors, drawers or shelves. */
export function declareStoragePart(params: AutoMovieArchetypeStorage.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "bookcase", form: own, model, mass, drawers, shelves, drawings, ...stated } =
    params;
  const form: AutoMovieArchetypeStorage.IForm = own ?? AutoMovieArchetypeStorage.FORMS[kind];
  const like: AutoMovieArchetypeStorage.Kind = own === undefined ? kind : alike(own);
  const listed: Partial<Record<string, Readonly<Record<string, object>>>> = STORAGE_MODELS;
  const { mass: empty, ...figures } = usual(like);
  // The published middle option of each catalogue, independent of property order.
  const standard = { wardrobe: "CLIP top 95", chest: "3832-E14", locker: "12x18",
    bookcase: "only", filingCabinet: "only" } as const;
  const options = listed[like] ?? { only: {} };
  const size = sized<Dimension>(
    {
      ...AutoMovieArchetypeStorage.REFERENCE.locker,
      ...AutoMovieArchetypeStorage.REFERENCE.bookcase,
      ...AutoMovieArchetypeStorage.REFERENCE[like],
      ...figures,
      ...options[model ?? standard[like]],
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
  const shelf = (over: PartMeasure) => {
    const board = blockSolid(
      material,
      [times(-0.5, inner), minus(over, panel), back],
      [times(0.5, inner), over, mouth],
      heft(2),
    );
    const site = padContact(
      [inner, minus(mouth, back)],
      [0, over, times(0.5, plus(back, mouth))],
      facing("+y"),
    );
    return { board, site };
  };
  const members: Record<string, IPartMember> = {};
  const pairs: (readonly [string, string])[] = [];
  const groups: IAutoMoviePartAssembly.IGroup[] = [];

  if (form.front === "drawers") {
    const asked: number = drawers ?? form.drawers;
    const pitch: PartMeasure = { operator: "/", left: minus(crown, below), right: asked };
    const slide = stated.slideLength ?? least(size.travel, minus(minus(mouth, back), size.rearGap));
    const drawer = slidingDrawer(
      { ...size, slideLength: slide },
      {
        key: "{bay}",
        material,
        middle: plus(below, times(minus({ dimension: "{bay}" }, 0.5), pitch)),
        pitch, inner, back, mouth,
      },
    );
    groups.push({
      count: { name: "drawers", value: asked, least: 1, most: MOST_COPIES, reason: "A chest has a drawer." },
      index: "bay", first: 1,
      each: memberGroup({
        members: { body: { solids: drawer.tracks }, ...drawer.members },
        couplings: [following("slide{bay}", "drawer{bay}", 0.5)],
      }),
    });
  } else {
    if (form.shelves === "hat") {
      const hat = shelf(plus(foot, size.shelfHeight));
      solids.shelf1 = hat.board;
      sites.shelf1 = hat.site;
    } else {
      const asked = shelves ?? form.shelves;
      const room = minus(ceiling, ground);
      const index = { dimension: "{shelf}" } as const;
      const { board, site } = shelf(raised
        ? plus(plus(ground, times({ operator: "/", left: minus(index, 1), right: asked }, room)), panel)
        : plus(plus(ground, times({ operator: "/", left: index, right: plus(asked, 1) }, room)), times(0.5, panel)));
      groups.push({
        count: { name: "shelves", value: asked, least: 0, most: MOST_COPIES, reason: "A case can be one space." },
        index: "shelf", first: 1,
        each: memberGroup({
          members: { body: { solids: { "shelf{shelf}": board }, sites: { "shelf{shelf}": site } } },
        }),
      });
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
  const assembly = declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    ...(groups.length ? { groups } : {}),
    // A single door hinged on one jamb cannot open about the other jamb.
    ...(form.front === "doors" && form.hinges !== "both" ? {} : { pairs }),
    totalKg: mass ?? empty,
    drawings,
  });
  if (model === undefined) return assembly;
  const base = assembly.uses[assembly.base]!;
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: {
        ...base,
        draw: {
          family: like,
          units: {},
          ...base.draw,
          choices: {
            ...base.draw?.choices,
            model: { value: model, options: Object.fromEntries(Object.keys(options).map((key) => [key, {}])) },
          },
        },
      },
    },
  };
}
