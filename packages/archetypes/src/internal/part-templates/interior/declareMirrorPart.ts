import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMirror } from "../../../models/architecture/interior/AutoMovieArchetypeMirror";
import { authoredLimits } from "../../authored-measures/authoredLimits";
import { MIRROR_WALL_FIT } from "../../mounted-fixtures/MIRROR_WALL_FIT";
import { standingMirrorFit } from "../../mounted-fixtures/standingMirrorFit";
import { FIXTURE_SIZES } from "../../mounted-fixtures/FIXTURE_SIZES";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { piercedBoard } from "./piercedBoard";

/** Glass with silver behind it. */
const SILVERED = { color: "#c9ccd0", opacity: 1 } as const;

/** Declare a framed mirror on the wall at `Z = 0`, or one on the floor that hangs between posts. */
export function declareMirrorPart(params: AutoMovieArchetypeMirror.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "wall" ? wallMirror(params) : standingMirror(params);
}

/** A glass that lies flush in its frame. */
function wallMirror(params: AutoMovieArchetypeMirror.IWallPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, size: model, mass, drawings, ...stated } = params;
  const size = sized<AutoMovieArchetypeMirror.Dimension>(
    {
      ...middled<AutoMovieArchetypeMirror.Dimension>(AutoMovieArchetypeMirror.BANDS.wall),
      ...AutoMovieArchetypeMirror.SIZES.wall![model ?? "24x36"],
      bottom: AutoMovieArchetypeMirror.REFERENCE.wall.bottom,
      glass: FIXTURE_SIZES.mirror.glass,
    },
    { ...stated, mass: mass ?? AutoMovieArchetypeMirror.REFERENCE.wall.mass },
  );
  return declareDrawnPart<AutoMovieArchetypeMirror.Dimension>(
    {
      family: "mirror",
      units: AutoMovieArchetypeMirror.UNITS,
      limits: authoredLimits<AutoMovieArchetypeMirror.Dimension>(AutoMovieArchetypeMirror.UNITS, {
        width: "The frame has a width.",
        height: "The frame has a height.",
        bottom: "The glass hangs above the floor.",
        frame: "The frame surrounds the glass.",
        offset: "The face stands off the wall.",
        glass: "The pane has a thickness.",
        mass: "The mirror has a mass.",
      }),
      constraints: MIRROR_WALL_FIT,
    },
    size,
    (bound) => wallAssembly(bound, drawings),
  );
}

/** The frame opening and reflecting face share the same clear spans. */
function wallAssembly(
  size: Readonly<Record<AutoMovieArchetypeMirror.Dimension, PartMeasure>>,
  drawings: AutoMovieArchetypeMirror.IPartOptions["drawings"],
): IAutoMoviePartAssembly {
  const { width, height, bottom, frame, offset, glass } = size;
  const x: PartMeasure = times(0.5, width);
  const across: PartMeasure = minus(width, times(2, frame));
  const up: PartMeasure = minus(height, times(2, frame));
  const foot: PartMeasure = minus(bottom, frame);
  const middle: PartMeasure = plus(bottom, times(0.5, up));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...piercedBoard(
            "stainlessSteel",
            "frame",
            [times(-1, x), foot, 0],
            [x, plus(foot, height), offset],
            [{ y: middle, height: up, across: { x: 0, width: across } }],
            heft(1),
          ),
          glass: blockSolid(
            "glass",
            [times(-0.5, across), bottom, minus(offset, glass)],
            [times(0.5, across), plus(bottom, up), offset],
            { ...heft(5), ...SILVERED },
          ),
        },
        sites: { face: padContact([across, up], [0, middle, offset], facing("+z")) },
      },
    },
    totalKg: size.mass,
    drawings,
  });
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** A glass on a board that hangs by two pins, or stands fixed where no tilt is stated. */
function standingMirror(params: AutoMovieArchetypeMirror.IChevalPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, tilt, mass, build, drawings, ...stated } = params;
  const frame = { ...AutoMovieArchetypeMirror.BUILD, ...build };
  const size = sized<AutoMovieArchetypeMirror.Dimension>(
    {
      ...middled<AutoMovieArchetypeMirror.Dimension>(AutoMovieArchetypeMirror.BANDS.cheval),
      panel: AutoMovieArchetypeMirror.REFERENCE.cheval.panel,
      foot: AutoMovieArchetypeMirror.REFERENCE.cheval.foot,
      glass: FIXTURE_SIZES.mirror.glass,
    },
    { ...stated, mass: mass ?? AutoMovieArchetypeMirror.REFERENCE.cheval.mass, tilt },
  );
  return declareDrawnPart<AutoMovieArchetypeMirror.Dimension>(
    {
      family: "mirror",
      units: AutoMovieArchetypeMirror.UNITS,
      limits: authoredLimits<AutoMovieArchetypeMirror.Dimension>(AutoMovieArchetypeMirror.UNITS, {
        width: "The stand has a width.",
        height: "The stand has a height.",
        depth: "The feet have a depth.",
        panel: "The panel has a thickness.",
        foot: "The feet have a height.",
        glass: "The pane has a thickness.",
        mass: "The mirror has a mass.",
        ...(stated.post === undefined ? {} : { post: "The posts have a width." }),
        ...(stated.pivot === undefined ? {} : { pivot: "The pins stand above the floor." }),
        ...(tilt === undefined ? {} : { tilt: "The panel tilts about its pins." }),
      }),
      constraints: standingMirrorFit(stated.post !== undefined, stated.pivot !== undefined, frame.play),
    },
    size,
    (bound) => standingAssembly(bound, params, frame, drawings),
  );
}

/** Mount the panel between its two pins, fixed when the author omits tilt. */
function standingAssembly(
  size: Readonly<Record<AutoMovieArchetypeMirror.Dimension, PartMeasure>>,
  params: AutoMovieArchetypeMirror.IChevalPartParams,
  { play, pin, rail }: AutoMovieArchetypeMirror.IBuild,
  drawings: AutoMovieArchetypeMirror.IPartOptions["drawings"],
): IAutoMoviePartAssembly {
  const { width, height, depth, panel, foot, glass } = size;
  const tilt = params.tilt === undefined ? undefined : size.tilt;
  // A post is as wide as the panel is thick, and the pins hold the middle of the panel.
  const post: PartMeasure = params.post === undefined ? panel : size.post;
  const pivot: PartMeasure = params.pivot === undefined ? times(0.5, plus(height, foot)) : size.pivot;
  const x: PartMeasure = times(0.5, width);
  const half: PartMeasure = times(0.5, panel);
  const edge: PartMeasure = minus(x, post, play);
  const across: PartMeasure = times(2, edge);
  const stand: Record<string, IPartSolid> = {
    rail: tubeSolid(
      "beech",
      [times(rail, times(0.5, foot)), 0],
      minus(width, times(2, post)),
      [minus(post, x), times(0.5, foot), 0],
      { turn: facing("+x"), ...heft(0.6) },
    ),
  };
  for (const [side, sign] of SIDES) {
    const [west, east] = sign === 1 ? [minus(x, post), x] : [times(-1, x), minus(post, x)];
    stand[`${side}Foot`] = blockSolid(
      "beech",
      [west, 0, times(-0.5, depth)],
      [east, foot, times(0.5, depth)],
      heft(0.5),
    );
    stand[`${side}Post`] = blockSolid(
      "beech",
      [west, foot, times(-1, half)],
      // Over the pin by half the width of the post.
      [east, plus(pivot, times(0.5, post)), half],
      heft(0.8),
    );
    stand[`${side}Pin`] = tubeSolid(
      "steel",
      [times(pin, times(0.5, panel)), 0],
      plus(times(0.5, post), play),
      [sign === 1 ? edge : minus(times(0.5, post), x), pivot, 0],
      { turn: facing("+x"), ...heft(0.02) },
    );
  }
  const hanging: IPartMember = {
    joint:
      tilt === undefined
        ? undefined
        : {
            type: "hinge",
            at: [0, pivot, 0],
            // The top leans to the front.
            turn: facing("+x"),
            range: [times(-1, tilt), tilt],
          },
    solids: {
      board: blockSolid(
        "birch",
        [times(-1, edge), foot, times(-1, half)],
        [edge, height, minus(half, glass)],
        heft(3),
      ),
      glass: blockSolid(
        "glass",
        [times(-1, edge), foot, minus(half, glass)],
        [edge, height, half],
        { ...heft(4), ...SILVERED },
      ),
    },
    sites: {
      face: padContact(
        [across, minus(height, foot)],
        [0, times(0.5, plus(height, foot)), half],
        facing("+z"),
      ),
    },
  };
  return declareMechanismPart({
    members: { body: { solids: stand }, [tilt === undefined ? "panel" : "tilt"]: hanging },
    totalKg: size.mass,
    drawings,
  });
}
