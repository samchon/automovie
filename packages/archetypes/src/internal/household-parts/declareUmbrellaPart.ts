import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeSkin } from "../../templates/mechanisms/AutoMovieArchetypeSkin";
import { MEASURE } from "../authored-measures/MEASURE";
import { catalogueSizing } from "../authored-measures/catalogueSizing";
import { nonzero } from "../authored-measures/nonzero";
import { scaled } from "../authored-measures/scaled";
import { UMBRELLA_COLORS } from "../handheld-accessories/UMBRELLA_COLORS";
import { UMBRELLA_UNITS } from "../handheld-accessories/UMBRELLA_UNITS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { turnedFrame } from "../part-templates/turnedFrame";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Coupling = IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>;
const { plus, less, times, over } = MEASURE;

/** Estimated bore of the tubular shaft by its radius. */
const BORE: number = 0.8;

/**
 * A stick umbrella on its handle, whose runner swings the ribs through their stretchers.
 *
 * One rib and its stretcher have the laws of their triangle, and all others go with them.
 *
 * `open` chooses the angle at which the ribs rest, and with it the place of the runner. The
 * cloth runs from the cap along the outer face of every rib. Each panel spans two ribs.
 */
export function declareUmbrellaPart(
  params: AutoMovieArchetypeUmbrella.IPartParams,
  models: typeof AutoMovieArchetypeUmbrella.MODELS,
  reference: typeof AutoMovieArchetypeUmbrella.REFERENCE,
  stock: typeof AutoMovieArchetypeUmbrella.BUILD,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const open: boolean = params.open ?? reference.open;
  const { size, sizing } = catalogueSizing(
    "umbrellaRunner", params.model ?? "classic", UMBRELLA_UNITS, models,
    {
      length: params.length,
      canopy: params.canopy,
      gripDiameter: params.gripDiameter ?? reference.gripDiameter,
    },
  );
  const original = params.length === undefined && params.canopy === undefined &&
    params.gripDiameter === undefined && params.build === undefined;
  const kg = params.kg ?? (original ? size.mass : undefined);
  const { ribThickness: side, runnerRadius: hub, opening } = build;
  const run: Measure = less(times(0.5, size.canopy), hub);
  const rib = { dimension: "ribLength" };
  const crank = { dimension: "ribCrank" };
  const rod = { dimension: "stretcherLength" };
  const folded = { dimension: "stretcherLean" };
  const closedDrop = plus(crank, rod);
  const openDrop = plus({ dimension: "pinDrop" }, { dimension: "stretcherDrop" });
  const stroke = less(closedDrop, openDrop);
  const lean: number = open ? opening : 0;
  const notch: Measure = less(size.length, build.ferrule);
  const lug = less(notch, open ? openDrop : closedDrop);
  const grip: Measure = times(0.5, size.gripDiameter);
  const away = (angle: Measure): readonly [Measure, Measure] =>
    open ? [times(-1, angle), 0] : [0, angle];
  const colors = { ...UMBRELLA_COLORS, ...params.colors };
  const plastic = { matter: "plastic", color: colors.metal } as const;

  const pieces: Record<string, IObjectPart.IPiece> = {
    handle: rodPiece(grip, build.handle, {
      matter: "plastic",
      color: colors.handle,
      at: [0, times(0.5, build.handle), 0],
    }),
    shaft: rodPiece(build.shaftRadius, less(notch, build.handle), {
      matter: "steel",
      color: colors.metal,
      bore: times(BORE, build.shaftRadius),
      at: [0, times(0.5, plus(notch, build.handle)), 0],
    }),
  };
  const mechanism: Record<string, IObjectPart.IPiece> = {
    cap: rodPiece(plus(hub, side), side, { ...plastic, at: [0, plus(notch, side), 0] }),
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
  const couplings: Coupling[] = [
    {
      // The runner carries the lug. The distance to the pin on the rib is the stretcher.
      type: "linkage",
      id: "ribLift",
      leader: { of: "runner" },
      follower: { of: "rib0" },
      point: { part: "rib0Bar", offset: { y: less(times(0.5, rib), crank) } },
      against: { part: "lug0" },
    },
    {
      // The inner end of the stretcher slides vertically in line with the socket.
      type: "linkage",
      id: "stretcherFold",
      leader: { of: "rib0" },
      follower: { of: "stretcher0" },
      point: { part: "stretcher0Bar", offset: { y: times(-0.5, rod) } },
      against: { part: "socket0", offset: { z: times(0.5, hub) } },
      along: { x: 0, y: 0, z: 1 },
    },
  ];
  const fixed: Record<string, IObjectPart.IPlaced> = {};
  const fittings: Record<string, IObjectPart.IPiece> = {};
  const hinges: Record<string, IObjectPart.IMove> = {};
  const index = "{rib}";
  const bearing = times({ dimension: index }, over(360, build.ribs));
  const radial = `radial${index}`;
  const runnerSide = `runnerSide${index}`;
  const arm = `arm${index}`;
  const ribMove = `rib${index}`;
  const stretcherMove = `stretcher${index}`;
  fixed[radial] = turnedFrame("y", bearing);
  fixed[runnerSide] = { on: "runner", ...turnedFrame("y", bearing) };
  fixed[arm] = { on: ribMove, at: [0, notch, hub], ...turnedFrame("x", times(-1, lean)) };
  fittings[`socket${index}`] = boxPiece([side, side, hub], {
    ...plastic,
    on: radial,
    at: [0, notch, times(0.5, hub)],
  });
  fittings[`lug${index}`] = boxPiece([side, side, side], {
    ...plastic,
    on: runnerSide,
    at: [0, lug, hub],
  });
  fittings[`rib${index}Bar`] = boxPiece([side, rib, side], {
    matter: "aluminium",
    color: colors.rib,
    on: arm,
    at: [0, times(-0.5, rib), 0],
  });
  const joint: IObjectPart.Point = [0, times(-1, crank), 0];
  fittings[`stretcher${index}Bar`] = rodPiece(build.stretcherRadius, rod, {
    matter: "steel",
    color: colors.metal,
    on: stretcherMove,
    at: joint,
    mount: [0, times(0.5, rod), 0],
    ...turnedFrame("x", open ? plus(lean, folded) : 0),
  });
  hinges[ribMove] = {
    type: "hinge",
    range: away(opening),
    drive: "follower",
    on: radial,
    at: [0, notch, hub],
    turn: OBJECT_TURNS.Y_TO_NEG_X,
  };
  hinges[stretcherMove] = {
    type: "hinge",
    range: away(plus(opening, folded)),
    drive: "follower",
    on: arm,
    at: joint,
    turns: [{ axis: "x", degrees: lean }, { axis: "z", degrees: -90 }],
  };
  const outside = times(0.5, side);
  const at = AutoMovieArchetypePart.ref(`${ribMove}Bar`, "base");
  const canopy = AutoMovieArchetypeSkin.declare({
    outcome: "drawn",
    web: { material: "fabric", color: colors.canopy, closed: true, lines: [] },
  });
  const umbrella = declareObjectPart({
    kg,
    pieces: dressPieces(pieces, FITTING_DETAILS.umbrella),
    sites: {
      grip: bodyGrip([0, times(0.5, build.handle), 0], "y-z", build.handle, grip, {
        matter: "plastic",
      }),
    },
    groups: [{
      index: "tip",
      enabled: nonzero<never>(build.ferrule),
      count: { name: "tip", value: 1, least: 1, reason: "The shaft ends in one ferrule." },
      atFirst: {
        pieces: dressPieces({
          ferrule: rodPiece(build.ferruleRadius, build.ferrule, {
            matter: "steel",
            color: colors.metal,
            at: [0, less(size.length, times(0.5, build.ferrule)), 0],
          }),
        }, FITTING_DETAILS.umbrella),
      },
    }, {
      count: { name: "ribs", value: build.ribs, least: 3, reason: "Three or more ribs enclose the canopy." },
      index: "rib",
      atFirst: {
        pieces: dressPieces(mechanism, FITTING_DETAILS.umbrella),
        moves,
        rig: { couplings },
        ...(canopy.contact === "none" && { webs: { canopy: canopy.web } }),
        ...(open ? {
          sites: {
            canopy: {
              at: [0, notch, 0],
              surface: { type: "round", radius: times(0.5, size.canopy) },
              matter: "fabric",
            },
          },
        } : {}),
      },
      each: {
        fixed,
        moves: hinges,
        pieces: fittings,
        webLines: {
          canopy: [[
            { at: AutoMovieArchetypePart.ref("cap", "base") },
            { at, offset: [0, times(0.5, rib), outside] },
            { at, offset: [0, times(-0.5, rib), outside] },
          ]],
        },
      },
      afterFirst: {
        rig: {
          couplings: [
            AutoMovieArchetypeCoupling.follow({ id: `${ribMove}Follows`, follower: ribMove, leader: "rib0" }),
            AutoMovieArchetypeCoupling.follow({ id: `${stretcherMove}Follows`, follower: stretcherMove, leader: "stretcher0" }),
          ],
        },
      },
    }],
  });
  return passedOn(umbrella, {
    bindings: { ...sizing.bindings, ribOpening: opening },
    draw: {
      ...sizing.draw,
      units: {
        ...sizing.draw.units,
        ribRun: "m", ribOpening: "degrees", ribLength: "m", ribDrop: "m", ribCrank: "m",
        pinDrop: "m", pinRun: "m", stretcherLength: "m", stretcherDrop: "m", stretcherLean: "degrees",
      },
      laws: {
        ribRun: run,
        ribLength: { type: "incline", projection: "ribRun", angle: "ribOpening", axis: "across" },
        ribDrop: { type: "projection", length: "ribLength", angle: "ribOpening", axis: "along" },
        ribCrank: scaled<string>(build.stretcherAt, rib),
        pinRun: scaled<string>(build.stretcherAt, { dimension: "ribRun" }),
        pinDrop: scaled<string>(build.stretcherAt, { dimension: "ribDrop" }),
        stretcherLength: scaled<string>(build.stretcher, rib),
        stretcherDrop: { type: "offset", distance: "stretcherLength", perpendicular: "pinRun", sense: "positive" },
        stretcherLean: { type: "inclination", rise: "pinRun", run: "stretcherDrop" },
      },
    },
  });
}
