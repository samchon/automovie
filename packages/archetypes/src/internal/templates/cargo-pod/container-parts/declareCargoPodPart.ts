import { CARGO_POD_REFERENCE } from "./CARGO_POD_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCargoPod } from "../../../../templates/props/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CARGO_POD_BUILD } from "../container-geometry/CARGO_POD_BUILD";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** A pod in three steps, a narrower base, a shell and a cap, whose front swings out as a hatch. */
export function declareCargoPodPart(
  params: AutoMovieArchetypeCargoPod.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypeCargoPod.Dimension, number>> = CARGO_POD_REFERENCE;
  const build = CARGO_POD_BUILD;
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const { size, kg } = ownSizes(reference, params, [params.matter]);
  const { width, height, depth } = size;
  const wall: Measure = scaled<string>(scaled<never>(0.5, build.wall), AutoMovieArchetypeMeasure.least<string>([width, depth]));
  // The base and the cap stand inside the shell's walls, so the three steps enclose one hold.
  const inner = {
    width: difference<string>(width, scaled<string>(2, wall)),
    depth: difference<string>(depth, scaled<string>(2, wall)),
    wall,
  };
  const baseBox = {
    width: scaled<string>(build.baseWidth, width),
    depth: scaled<string>(build.baseWidth, depth),
    wall,
  };
  const capBox = {
    width: scaled<string>(build.capWidth, width),
    depth: scaled<string>(build.capWidth, depth),
  };
  const foot: Measure = scaled<string>(build.base, height);
  const shell: Measure = scaled<string>(difference<never>(difference<never>(1, build.base), build.cap), height);
  const crown: Measure = sum<string>(foot, shell);
  const capRise: Measure = scaled<string>(build.cap, height);
  const roof: Measure = scaled<string>(build.roof, capRise);
  const base = {
    ...baseBox,
    height: foot,
    floor: scaled<string>(build.floor, foot),
  };
  const middle: Measure = sum<string>(foot, scaled<string>(0.5, shell));
  const z: Measure = scaled<string>(0.5, depth);
  const x: Measure = scaled<string>(0.5, width);
  const capWall: Measure = difference<string>(capRise, roof);
  const capMiddle: Measure = sum<string>(crown, scaled<string>(0.5, capWall));
  const capX: Measure = scaled<string>(0.5, difference<string>(capBox.width, wall));
  const capZ: Measure = scaled<string>(0.5, difference<string>(capBox.depth, wall));
  const side: IObjectPart.Point = [wall, shell, difference<string>(depth, scaled<string>(2, wall))];
  const capSide: IObjectPart.Point = [
    wall,
    capWall,
    difference<string>(capBox.depth, scaled<string>(2, wall)),
  ];
  const shellX: Measure = difference<string>(x, scaled<string>(0.5, wall));
  const shellZ: Measure = difference<string>(z, scaled<string>(0.5, wall));
  const handle = barHandle("hatchHandle", {
    lay: "y+z",
    at: [difference<string>(x, scaled<string>(build.handle.inset, width)), middle, z],
    length: scaled<string>(build.handle.length, shell),
    radius: scaled<never>(0.5, build.handle.thickness),
    stand: build.handle.standoff,
    posts: build.handle.posts,
    matter,
    on: "hatch",
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...openBoxPieces(base, { matter }),
        shellBack: boxPiece([width, shell, wall], {
          matter,
          at: [0, middle, scaled<string>(-1, shellZ)],
        }),
        shellLeft: boxPiece(side, { matter, at: [shellX, middle, 0] }),
        shellRight: boxPiece(side, { matter, at: [scaled<string>(-1, shellX), middle, 0] }),
        hatchPanel: boxPiece([width, shell, wall], {
          matter,
          on: "hatch",
          at: [0, middle, shellZ],
        }),
        capFront: boxPiece([capBox.width, capWall, wall], { matter, at: [0, capMiddle, capZ] }),
        capBack: boxPiece([capBox.width, capWall, wall], {
          matter,
          at: [0, capMiddle, scaled<string>(-1, capZ)],
        }),
        capLeft: boxPiece(capSide, { matter, at: [capX, capMiddle, 0] }),
        capRight: boxPiece(capSide, { matter, at: [scaled<string>(-1, capX), capMiddle, 0] }),
        roof: boxPiece([capBox.width, roof, capBox.depth], {
          matter,
          at: [0, difference<string>(height, scaled<string>(0.5, roof)), 0],
        }),
        ...handle.pieces,
      },
      [
        [/^hatchHandleBar$/, APPARATUS_DRESSES.tubeY],
        [/^hatchHandlePost/, APPARATUS_DRESSES.tubeZ],
        [/./, JOINERY_DRESSES.board],
      ],
    ),
    moves: {
      hatch: {
        type: "hinge",
        at: [scaled<string>(-1, x), middle, z],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, params.opening ?? build.opening],
      },
    },
    sites: {
      ...boxSites(base, matter),
      // The hold is entered through the hatch, whose opening looks to the front.
      mouth: {
        at: [0, middle, z],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: inner.width, depth: shell },
      },
      mount: {
        surface: { type: "rectangle", width: baseBox.width, depth: baseBox.depth },
        matter,
      },
      top: {
        at: [0, height, 0],
        surface: { type: "rectangle", width: capBox.width, depth: capBox.depth },
        matter,
      },
      grip: handle.site,
    },
  });
}
