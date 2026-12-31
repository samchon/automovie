import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBookcase } from "../../../../../templates/furniture/AutoMovieArchetypeBookcase";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

type Dimension = Exclude<AutoMovieArchetypeBookcase.Dimension, "mass">;

/** Declare an open bookcase on a plinth, with a shelf board in each equal bay. */
export function declareBookcasePart(
  params: AutoMovieArchetypeBookcase.IPartParams = {},
): IAutoMoviePartAssembly {
  const { shelves, mass, drawings, ...stated } = params;
  const size = sized<Dimension>(
    { width: 0.8, depth: 0.28, height: 2.02, panel: 0.02, plinth: 0.12 },
    stated,
  );
  const { width, height, depth, panel, plinth } = size;
  const material: IPartSolid["material"] = "birch";
  const foot: PartMeasure = 0;
  const crown = plus(foot, height);
  const x = times(0.5, width);
  const rear = times(-0.5, depth);
  const mouth = times(0.5, depth);
  const inner = minus(width, times(2, panel));
  const back = plus(rear, panel);
  const ground = plus(foot, plinth);
  const ceiling = minus(crown, panel);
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
  const sites: Record<string, IPartContact> = {
    push: padContact([depth, crown], [x, times(0.5, crown), 0], facing("+x")),
    top: padContact([width, depth], [0, crown, 0], facing("+y")),
  };
  const asked: number = shelves ?? 5;
  const room = minus(ceiling, ground);
  const index: PartMeasure = { dimension: "{shelf}" };
  const share = AutoMovieArchetypeMeasure.ratio<string>(
    AutoMovieArchetypeMeasure.difference<string>(index, 1),
    asked,
  );
  const over = plus(plus(ground, times(share, room)), panel);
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
  return declareMechanismPart({
    members: { body: { solids, sites } },
    groups: [{
      count: { name: "shelves", value: asked, least: 0, most: MOST_COPIES, reason: "A case can be one space." },
      index: "shelf",
      first: 1,
      each: memberGroup({
        members: { body: { solids: { "shelf{shelf}": board }, sites: { "shelf{shelf}": site } } },
      }),
    }],
    totalKg: mass ?? 34,
    drawings,
  });
}
