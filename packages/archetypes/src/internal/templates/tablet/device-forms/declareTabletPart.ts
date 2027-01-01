import { TABLET_MODELS } from "../handheld-electronics/TABLET_MODELS";
import { TABLET_BUILD } from "../handheld-electronics/TABLET_BUILD";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTablet } from "../../../../templates/props/AutoMovieArchetypeTablet";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { deviceCase } from "./deviceCase";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

/**
 * Density of a tablet's shell with the battery and boards in it, kg/m³. With it the
 * catalogue tablet weighs what its maker states beside its glass.
 */
const HOUSING: number = 1340;

/** How far a drawn mark stands off its surface, so that it shows, metres. */
const RELIEF: number = 0.00005;

/** An upright tablet: a metal shell behind one plate of glass, with the power key on top. */
export function declareTabletPart(
  params: AutoMovieArchetypeTablet.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeTablet.MODELS = TABLET_MODELS;
  const build: AutoMovieArchetypeTablet.IBuild = { ...TABLET_BUILD, ...params.build };
  const { size, kg, sizing } = deviceCase("tablet", params.model ?? "wifi", models, params);
  const { width, height, thickness } = size;
  const { display, lens, topButton } = build;
  const face: Measure = scaled<string>(0.5, thickness);
  const middle: Measure = scaled<string>(0.5, height);
  const plate: Measure = scaled<string>(build.glass, thickness);
  const stroke: Measure = scaled<string>(topButton.travel, thickness);
  const slab = (
    from: IAutoMovieModelDeclaration.IBind<number, never>,
    share: IAutoMovieModelDeclaration.IBind<number, never>,
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
  ): IObjectPart.IPiece =>
    boxPiece([width, height, scaled<string>(share, thickness)], {
      ...more,
      at: [0, middle, scaled<string>(difference<never>(sum<never>(from, scaled<never>(0.5, share)), 0.5), thickness)],
      slab: {
        along: "z",
        corner: scaled<string>(build.corner, width),
        round: scaled<string>(0.3, plate),
      },
    });
  const lensAt: IObjectPart.Point = [
    scaled<string>(lens.x, width),
    scaled<string>(lens.y, height),
    scaled<string>(-1, face),
  ];
  const keyX: Measure = scaled<string>(topButton.at, width);
  const keyTop: IObjectPart.Point = [keyX, sum<string>(height, stroke), 0];
  const [keyLength, keyBreadth] = [
    scaled<string>(topButton.length, width),
    scaled<string>(topButton.breadth, thickness),
  ] as const;
  const device = declareObjectPart({
    kg,
    pieces: {
      shell: slab(0, difference<never>(1, build.glass), { matter: "aluminium", kgPerM3: HOUSING }),
      glass: slab(difference<never>(1, build.glass), build.glass, { matter: "glass" }),
      display: boxPiece(
        [scaled<string>(display.width, width), scaled<string>(display.height, height), RELIEF],
        {
          matter: "glass",
          drawn: true,
          at: [0, middle, sum<string>(face, scaled<never>(0.5, RELIEF))],
          slab: {
            along: "z",
            corner: scaled<string>(display.corner, width),
            round: scaled<string>(0.3, RELIEF),
          },
        },
      ),
      lensGlass: rodPiece(scaled<string>(scaled<never>(0.5, lens.diameter), width), RELIEF, {
        matter: "glass",
        drawn: true,
        at: [lensAt[0], lensAt[1], difference<string>(lensAt[2], scaled<never>(0.5, RELIEF))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      topKey: boxPiece([keyLength, stroke, keyBreadth], {
        matter: "aluminium",
        on: "topButton",
        at: [keyX, sum<string>(height, scaled<string>(0.5, stroke)), 0],
      }),
    },
    moves: {
      topButton: {
        type: "slide",
        range: [0, stroke],
        at: keyTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    sites: {
      grip: bodyGrip([0, middle, 0], "y-z", height, face, { matter: "aluminium" }),
      face: {
        at: [0, middle, face],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: scaled<string>(display.width, width),
          depth: scaled<string>(display.height, height),
        },
        matter: "glass",
      },
      lens: {
        at: lensAt,
        turn: OBJECT_TURNS.NEG_X_FACING_NEG_Z,
        surface: { type: "round", radius: scaled<string>(scaled<never>(0.5, lens.diameter), width) },
        matter: "glass",
      },
      topButtonPush: {
        at: keyTop,
        surface: { type: "rectangle", width: keyLength, depth: keyBreadth },
        matter: "aluminium",
        on: "topButton",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(device, sizing) },
    joins: {},
    ...forwarded("drawn", device),
  });
}
