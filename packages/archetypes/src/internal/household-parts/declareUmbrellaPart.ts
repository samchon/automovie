import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import { UMBRELLA_COLORS } from "../handheld-accessories/UMBRELLA_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Term = IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingFormula.ITerm, string>;
type Coupling = IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>;
type Channel = IAutoMovieModelDeclaration.IBind<
  NonNullable<IAutoMovieModelRig["channels"]>[number],
  string
>;

const { plus, less, times, over, least, most, sine, cosine, arcsine } = MEASURE;

/** Estimated bore of the tubular shaft by its radius. */
const BORE: number = 0.8;

/** How far the table of a rib's angle may miss its law, degrees. It moves a pin by 10 micrometres. */
const RIB_MISS: number = 0.003;

/** The drawn cloth: its inner side by its outer one, and what of its hem is left at the notch. */
const CLOTH = { inside: 0.997, crown: 0.02 } as const;

/**
 * A stick umbrella on its handle, whose runner swings the ribs through their stretchers.
 *
 * One rib and its stretcher have the laws of their triangle, and all others go with them.
 *
 * `open` chooses the angle at which the ribs rest, and with it the place of the runner. The
 * cloth is drawn alone, as a cone over the ribs' ends and a sleeve round their upper part, and
 * both take their size from the angle of the ribs.
 */
export function declareUmbrellaPart(
  params: AutoMovieArchetypeUmbrella.IPartParams,
  models: typeof AutoMovieArchetypeUmbrella.MODELS,
  reference: typeof AutoMovieArchetypeUmbrella.REFERENCE,
  stock: typeof AutoMovieArchetypeUmbrella.BUILD,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const open: boolean = params.open ?? reference.open;
  const made = models[params.model ?? "classic"] as Readonly<
    Record<"length" | "canopy" | "mass", number>
  >;
  const { size, kg } = ownSizes(made, params, [params.gripDiameter, params.build]);
  const { ribThickness: side, runnerRadius: hub, opening } = build;
  const run: Measure = less(times(0.5, params.canopy ?? made.canopy), hub);
  const rib: Measure = over(run, sine(opening));
  const crank: Measure = times(build.stretcherAt, rib);
  const rod: Measure = times(build.stretcher, rib);
  const ratio: number = build.stretcherAt / build.stretcher;
  /** How far a stretcher stands from hanging while its rib stands at an angle, degrees. */
  const folded = (angle: Measure): Measure => arcsine(times(ratio, sine(angle)));
  /** How far the runner hangs below the notch then, metres. */
  const drop = (angle: Measure): Measure =>
    plus(times(crank, cosine(angle)), times(rod, cosine(folded(angle))));

  const stroke: Measure = less(plus(crank, rod), drop(opening));
  const lean: number = open ? opening : 0;
  const notch: Measure = less(size.length, build.ferrule);
  const lug: Measure = less(notch, drop(lean));
  const grip: Measure = times(0.5, params.gripDiameter ?? reference.gripDiameter);
  const away = (angle: Measure): readonly [Measure, Measure] =>
    open ? [times(-1, angle), 0] : [0, angle];
  const colors = { ...UMBRELLA_COLORS, ...params.colors };
  const plastic = { matter: "plastic", color: colors.metal } as const;

  const pieces: Record<string, IObjectPart.IPiece> = {
    handle: rodPiece(grip, build.handle, {
      matter: "plastic",
      color: colors.handle,
      at: [0, 0.5 * build.handle, 0],
    }),
    shaft: rodPiece(build.shaftRadius, less(notch, build.handle), {
      matter: "steel",
      color: colors.metal,
      bore: BORE * build.shaftRadius,
      at: [0, times(0.5, plus(notch, build.handle)), 0],
    }),
    ...(build.ferrule > 0
      ? {
          ferrule: rodPiece(build.ferruleRadius, build.ferrule, {
            matter: "steel",
            color: colors.metal,
            at: [0, less(size.length, 0.5 * build.ferrule), 0],
          }),
        }
      : {}),
    cap: rodPiece(hub + side, side, { ...plastic, at: [0, plus(notch, side), 0] }),
    runner: rodPiece(hub, build.runner, {
      ...plastic,
      bore: build.shaftRadius,
      on: "runner",
      at: [0, lug, 0],
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {
    runner: {
      type: "slide",
      range: [0, stroke],
      at: [0, lug, 0],
      turn: open ? OBJECT_TURNS.Y_TO_NEG_Y : OBJECT_TURNS.IDENTITY,
    },
  };
  const angle: Term = { type: "+", left: "leader", right: lean };
  /** How far the runner stands from where rib and stretcher hang in one line, metres. */
  const raised: Term = open ? { type: "-", left: stroke, right: "leader" } : "leader";
  const couplings: Coupling[] = [
    {
      // Half the angle at the notch, from the three sides of rib, stretcher and shaft.
      type: "formula",
      id: "ribLift",
      leader: { of: "runner" },
      follower: { of: "rib0" },
      within: RIB_MISS,
      value: {
        type: "-",
        left: {
          type: "*",
          left: 2,
          right: {
            type: "asin",
            of: {
              type: "sqrt",
              of: {
                type: "max",
                left: 0,
                right: {
                  type: "/",
                  left: { type: "*", left: raised, right: { type: "-", left: times(2, rod), right: raised } },
                  right: {
                    type: "*",
                    left: times(4, crank),
                    right: { type: "-", left: plus(crank, rod), right: raised },
                  },
                },
              },
            },
          },
        },
        right: lean,
      },
    },
    {
      // On the same triangle, both reach as far from the shaft.
      type: "formula",
      id: "stretcherFold",
      leader: { of: "rib0" },
      follower: { of: "stretcher0" },
      value: {
        type: "-",
        left: {
          type: "+",
          left: angle,
          right: {
            type: "asin",
            of: { type: "*", left: ratio, right: { type: "sin", of: angle } },
          },
        },
        right: plus(lean, folded(lean)),
      },
    },
  ];
  const ribs: number = builtCount(build.ribs, 1);
  for (let index = 0; index < ribs; ++index) {
    const bearing: number = (360 * index) / ribs;
    const yaw: IObjectPart.Turn = tilted("y", bearing);
    const sx: Measure = sine(bearing);
    const cz: Measure = cosine(bearing);
    /** A place on the side of this rib, by its way from the axis and down from the notch. */
    const place = (out: Measure, down: Measure): IObjectPart.Point => [
      times(out, sx),
      less(notch, down),
      times(out, cz),
    ];
    const [ribMove, stretcherMove]: readonly [string, string] = [
      `rib${index}`,
      `stretcher${index}`,
    ];
    const joint: IObjectPart.Point = place(
      plus(hub, times(crank, sine(lean))),
      times(crank, cosine(lean)),
    );
    pieces[`socket${index}`] = boxPiece([side, side, hub], {
      ...plastic,
      at: place(0.5 * hub, 0),
      turn: yaw,
    });
    pieces[`lug${index}`] = boxPiece([side, side, side], {
      ...plastic,
      on: "runner",
      at: place(hub, drop(lean)),
      turn: yaw,
    });
    pieces[`rib${index}Bar`] = boxPiece([side, rib, side], {
      matter: "aluminium",
      color: colors.rib,
      on: ribMove,
      at: place(
        plus(hub, times(0.5, times(rib, sine(lean)))),
        times(0.5, times(rib, cosine(lean))),
      ),
      turn: composedTurn(yaw, tilted("x", -lean)),
    });
    pieces[`stretcher${index}Bar`] = rodPiece(build.stretcherRadius, rod, {
      matter: "steel",
      color: colors.metal,
      on: stretcherMove,
      at: place(
        plus(hub, times(0.5, times(crank, sine(lean)))),
        times(0.5, plus(times(crank, cosine(lean)), drop(lean))),
      ),
      turn: composedTurn(yaw, tilted("x", folded(lean))),
    });
    moves[ribMove] = {
      type: "hinge",
      range: away(opening),
      drive: "follower",
      at: place(hub, 0),
      turn: composedTurn(yaw, OBJECT_TURNS.Y_TO_NEG_X),
    };
    moves[stretcherMove] = {
      type: "hinge",
      range: away(plus(opening, folded(opening))),
      drive: "follower",
      on: ribMove,
      at: joint,
      turn: composedTurn(yaw, OBJECT_TURNS.Y_TO_POS_X_ROLL),
    };
    if (index > 0) couplings.push(alike(ribMove, "rib0"), alike(stretcherMove, "stretcher0"));
  }
  const cloth = clothOf({
    cover: hub + side,
    rib,
    lean,
    opening,
    angle,
    color: colors.canopy,
  });
  return declareObjectPart({
    counts: {
      ribs: { count: build.ribs, least: 1, reason: "The canopy hangs on ribs." },
    },
    kg,
    pieces: dressPieces(
      {
        ...pieces,
        ...(ribs === 0 ? {} : {
        canopy: { ...cloth.canopy, at: [0, plus(notch, 0.5 * side), 0] },
        sleeve: { ...cloth.sleeve, at: [0, plus(notch, 0.5 * side), 0] },
        }),
      },
      FITTING_DETAILS.umbrella,
    ),
    moves,
    sites: {
      grip: bodyGrip([0, 0.5 * build.handle, 0], "y-z", build.handle, grip, {
        matter: "plastic",
      }),
      ...(open && ribs > 0
        ? {
            canopy: {
              at: [0, notch, 0],
              surface: { type: "round", radius: plus(hub, run) },
              matter: "fabric",
            } as const,
          }
        : {}),
    },
    ...(ribs === 0 ? {} : {
      rig: { channels: cloth.channels, couplings: [...couplings, ...cloth.couplings] },
      outputs: cloth.outputs,
    }),
  });
}

/** Turns one joint as far as another one. */
function alike(follower: string, leader: string): Coupling {
  return {
    type: "sum",
    id: `${follower}Follows`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: -1 },
    ],
    range: { least: 0, most: 0 },
  };
}

/**
 * The cloth at rest and how it follows the ribs.
 *
 * Its cone grows with the way of the ribs' ends from the shaft and sinks with their height.
 * Near the notch the ribs stand no closer together than their ring, so a sleeve as wide as the
 * ring goes on from there to where the cone is wider.
 */
function clothOf(cloth: {
  /** Radius of the cloth over the ribs' ring, and the length of a rib, metres. */
  readonly cover: number;
  readonly rib: Measure;

  /** Where the ribs rest and how far they open, degrees. */
  readonly lean: number;
  readonly opening: number;

  /** The angle of the ribs, by the joint of the first one. */
  readonly angle: Term;
  readonly color: string;
}): {
  readonly canopy: IObjectPart.IPiece;
  readonly sleeve: IObjectPart.IPiece;
  readonly channels: readonly Channel[];
  readonly couplings: readonly Coupling[];
  readonly outputs: NonNullable<IObjectPart["outputs"]>;
} {
  const { cover, rib, lean, opening, angle } = cloth;
  const hem = (at: Measure): Measure => plus(cover, times(rib, sine(at)));
  const reach: Measure = hem(lean);
  const height: Measure = times(rib, cosine(lean));
  const upper: Measure = over(times(height, cover), reach);
  const hemTerm: Term = {
    type: "+",
    left: cover,
    right: { type: "*", left: rib, right: { type: "sin", of: angle } },
  };
  const heightTerm: Term = {
    type: "*",
    left: rib,
    right: { type: "cos", of: angle },
  };
  const sizes = [
    {
      id: "canopySpread",
      ends: (at: Measure): Measure => over(hem(at), reach),
      value: { type: "/", left: hemTerm, right: reach },
      scales: [["canopy", "x"], ["canopy", "z"]],
    },
    {
      id: "canopyDrop",
      ends: (at: Measure): Measure => over(times(rib, cosine(at)), height),
      value: { type: "/", left: heightTerm, right: height },
      scales: [["canopy", "y"]],
    },
    {
      id: "sleeveDrop",
      ends: (at: Measure): Measure =>
        over(over(times(times(rib, cosine(at)), cover), hem(at)), upper),
      value: {
        type: "/",
        left: { type: "*", left: heightTerm, right: cover },
        right: { type: "*", left: hemTerm, right: upper },
      },
      scales: [["sleeve", "y"]],
    },
  ] as const satisfies readonly {
    readonly id: string;
    readonly ends: (at: Measure) => Measure;
    readonly value: Term;
    readonly scales: readonly (readonly [string, "x" | "y" | "z"])[];
  }[];
  const drawn = { matter: "fabric", color: cloth.color, drawn: true } as const;
  return {
    canopy: turnedPiece(
      [
        { y: times(-1, height), radius: reach, bore: times(CLOTH.inside, reach) },
        {
          y: 0,
          radius: times(CLOTH.crown, reach),
          bore: times(CLOTH.inside * CLOTH.crown, reach),
        },
      ],
      drawn,
    ),
    sleeve: turnedPiece(
      [
        { y: times(-1, upper), radius: cover, bore: CLOTH.inside * cover },
        { y: 0, radius: cover, bore: CLOTH.inside * cover },
      ],
      drawn,
    ),
    channels: sizes.map(({ id, ends }) => {
      const far: Measure = less(ends(lean === 0 ? opening : 0), 1);
      return {
        id,
        unit: "share",
        range: { least: least(0, far), most: most(0, far) },
        rest: 0,
      };
    }),
    couplings: sizes.map(({ id, value }) => ({
      type: "formula",
      id: `${id}Law`,
      leader: { of: "rib0" },
      follower: { of: id },
      value: { type: "-", left: value, right: 1 },
    })),
    outputs: sizes.flatMap(({ id, scales }) =>
      scales.map(([part, axis]) => ({
        channel: id,
        factor: 1,
        to: { type: "scale" as const, part, axis },
      })),
    ),
  };
}
