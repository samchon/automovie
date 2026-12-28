import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { DESK_TOOLS_COLORS } from "../desk-tools/DESK_TOOLS_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** A pressed steel shell as a whole, kilograms per cubic metre; an estimate. */
const PRESSED: number = 600;

/** A stapler on its base, its mouth toward `+Z`, its cap over the magazine. */
export function declareStaplerPart(
  params: AutoMovieArchetypeDeskTools.IStaplerPartParams,
  reference: (typeof AutoMovieArchetypeDeskTools.REFERENCE)["stapler"],
  stock: AutoMovieArchetypeDeskTools.IStaplerBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...DESK_TOOLS_COLORS.stapler, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { length, width, baseHeight: base, armHeight: arm, throatHeight: throat } = size;
  const { magazine } = build;
  const half: Measure = scaled<string>(0.5, length);
  const side: Measure = scaled<string>(0.5, width);
  const open: Measure = sum<string>(base, throat);
  const back: Measure = scaled<string>(-1, half);
  const post: Measure = scaled<string>(build.post, length);
  const anvil: Measure = scaled<string>(build.anvil, throat);
  const wall: Measure = scaled<string>(magazine.wall, width);
  const outer: Measure = scaled<string>(magazine.width, side);
  const inner: Measure = difference<string>(outer, wall);
  const deep: Measure = scaled<string>(magazine.height, arm);
  const long: Measure = scaled<string>(magazine.length, length);
  const front: Measure = scaled<string>(0.5, long);
  const pin: Measure = sum<string>(back, post);
  const lid: Measure = scaled<string>(1 - magazine.height, arm);
  const [anvilDepth, staples]: readonly [Measure, Measure] = [
    scaled<string>(build.anvilDepth, length),
    scaled<string>(build.staples, length),
  ];
  const strip: Measure = scaled<string>(build.strip.height, difference<string>(deep, wall));
  // Seen from above, base and cap are as long and wide as the stapler with a round front. They
  // lie on their backs, so the front is at the lower end of their own plane.
  const nose: Measure = difference<string>(side, half);
  const shell = (
    height: Measure,
    thick: Measure,
    color: string,
    on?: string,
  ): IObjectPart.IPiece => ({
    matter: "steel",
    color,
    kgPerM3: PRESSED,
    at: [0, height, 0],
    turn: OBJECT_TURNS.Y_TO_NEG_Z,
    ...(on !== undefined ? { on } : {}),
    shape: {
      type: "extrusion",
      outer: [
        { center: { x: 0, y: nose }, radii: { x: side, y: side }, from: 180, to: 360 },
        { x: side, y: half },
        { x: scaled<string>(-1, side), y: half },
      ],
      depth: thick,
    },
    volume: product<string>(
      thick,
      width,
      difference<string>(length, scaled<string>(1 - Math.PI / 4, side)),
    ),
  });
  const steel = { matter: "steel", color: colors.steel } as const;
  const on = "pressTop";
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        base: shell(scaled<string>(0.5, base), base, colors.body),
        pedestal: boxPiece([scaled<string>(build.pedestal, width), throat, post], {
          matter: "steel",
          color: colors.body,
          kgPerM3: PRESSED,
          at: [
            0,
            sum<string>(base, scaled<string>(0.5, throat)),
            sum<string>(back, scaled<string>(0.5, post)),
          ],
        }),
        anvil: boxPiece([scaled<string>(2, outer), anvil, anvilDepth], {
          ...steel,
          at: [
            0,
            sum<string>(base, scaled<string>(0.5, anvil)),
            difference<string>(front, scaled<string>(0.5, anvilDepth)),
          ],
        }),
        // A channel, open to the cap over it.
        channel: {
          ...steel,
          on,
          at: [0, open, 0],
          shape: {
            type: "extrusion",
            outer: [
              { x: scaled<string>(-1, outer), y: 0 },
              { x: outer, y: 0 },
              { x: outer, y: deep },
              { x: inner, y: deep },
              { x: inner, y: wall },
              { x: scaled<string>(-1, inner), y: wall },
              { x: scaled<string>(-1, inner), y: deep },
              { x: scaled<string>(-1, outer), y: deep },
            ],
            depth: long,
          },
          volume: product<string>(
            scaled<string>(2, long),
            wall,
            sum<string>(outer, difference<string>(deep, wall)),
          ),
        },
        staples: boxPiece([scaled<string>(2 * build.strip.width, inner), strip, staples], {
          ...steel,
          on,
          at: [
            0,
            sum<string>(sum<string>(open, wall), scaled<string>(0.5, strip)),
            difference<string>(front, scaled<string>(0.5, staples)),
          ],
        }),
        cap: shell(
          sum<string>(sum<string>(open, deep), scaled<string>(0.5, lid)),
          lid,
          colors.cap,
          "capLift",
        ),
      },
      [[/^(?:pedestal|anvil|staples)$/, JOINERY_DRESSES.board]],
    ),
    moves: {
      // The front of the magazine comes down to the anvil.
      pressTop: {
        type: "hinge",
        range: [
          0,
          {
            function: "asin",
            of: quotient<string>(
              difference<string>(throat, anvil),
              difference<string>(front, pin),
            ),
          },
        ],
        at: [0, open, pin],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      capLift: {
        type: "hinge",
        range: [0, build.opening],
        on,
        at: [0, sum<string>(open, deep), back],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      push: {
        at: [0, sum<string>(open, arm), scaled<string>(0.25, length)],
        surface: { type: "rectangle", width, depth: half },
        matter: "steel",
        on: "capLift",
      },
      magazine: {
        at: [0, sum<string>(open, wall), 0],
        surface: { type: "rectangle", width: scaled<string>(2, inner), depth: long },
        height: difference<string>(deep, wall),
        matter: "steel",
        on,
      },
      mouth: {
        at: [0, sum<string>(base, scaled<string>(0.5, throat)), half],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width, depth: throat },
      },
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth: length },
        matter: "rubber",
      },
    },
  });
}
