import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A Wing Chun wooden dummy standing over the floor along `+Y` with arms and angled leg toward
 * `+Z`, optional slatted mounting frame, optional trunk give slider and optional arm mortise
 * play hinges.
 */
export function declareWoodenDummyPart(
  input: AutoMovieArchetypeWoodenDummy.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = 1.45,
    diameter = 0.21,
    shoulder = 1.3,
    arm = 0.3,
    leg = 0.635,
    massKg = 35,
    upperDrop = 0.24,
    lowerDrop = 0.33,
    armRadius = 0.025,
    legRadius = 0.035,
    root = 0.06,
    tip = 0.12,
    kneeReach = 0.28,
    below = legRadius,
    mount,
    play,
  } = input;
  const colors = { ...TRAINING_COLORS.woodenDummy, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.woodenDummy, piece);

  const radius: Measure = M.times(0.5, diameter);
  const middle: Measure = M.less(shoulder, upperDrop);
  const knee: Measure = M.less(middle, lowerDrop);
  const reach: Measure = M.plus(radius, arm);
  const foot: Measure = M.plus(radius, leg);
  const bend: Measure = M.plus(radius, kneeReach);
  const ahead: Measure = M.less(leg, kneeReach);
  const legLowerLength: Measure = M.root(M.plus(M.times(ahead, ahead), M.times(knee, knee)));
  // The lower leg's flat bottom cap rim meets y = 0 along its slanted axis.
  const footCenterY: Measure = M.over(M.times(legRadius, ahead), legLowerLength);
  const footCenterZ: Measure = M.less(
    foot,
    M.over(M.times(legRadius, M.times(ahead, ahead)), M.times(knee, legLowerLength)),
  );
  const trunkBottom: Measure = M.less(knee, below);
  const armWidth: Measure = M.times(2, armRadius);
  const legWidth: Measure = M.times(2, legRadius);

  const gives: boolean = mount?.give !== undefined;
  const hasPlay: boolean = play !== undefined;

  const trunkSolids: Record<string, IStandingBodies.Solid> = {
    trunk: {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      shape: roundRod(height, radius),
      at: [0, trunkBottom, 0],
      drawing: dress("trunk"),
    },
    legUpper: {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      ...strutBetween([0, knee, 0], [0, knee, bend], legRadius),
      drawing: dress("legUpper"),
    },
    legLower: {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      ...strutBetween([0, knee, bend], [0, footCenterY, footCenterZ], legRadius),
    },
  };

  const trunkSites: Record<string, IStandingBodies.ISite> = {
    trunk: {
      at: [0, M.less(shoulder, M.times(0.5, upperDrop)), radius],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width: diameter, depth: diameter },
    },
    leg: {
      at: [0, M.plus(knee, legRadius), bend],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width: legWidth, depth: legWidth },
    },
  };

  const frameSolids: Record<string, IStandingBodies.Solid> = {};
  if (mount !== undefined) {
    const slatW: Measure = M.plus(mount.span, mount.post);
    const postH: Measure = M.plus(mount.upper, M.times(0.5, mount.slat));
    frameSolids["slatUpper"] = {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      shape: { type: "box", width: slatW, height: mount.slat, depth: mount.slatDepth },
      at: [0, mount.upper, 0],
      drawing: dress("slat-upper"),
    };
    frameSolids["slatLower"] = {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      shape: { type: "box", width: slatW, height: mount.slat, depth: mount.slatDepth },
      at: [0, mount.lower, 0],
      drawing: dress("slat-lower"),
    };
    for (const [name, side] of [["postLeft", 0.5], ["postRight", -0.5]] as const) {
      frameSolids[name] = {
        material: "wood",
        color: colors.posts,
        weight: { type: "allocated" },
        shape: { type: "box", width: mount.post, height: postH, depth: mount.post },
        at: [M.times(side, mount.span), M.times(0.5, postH), 0],
        drawing: dress("post-left"),
      };
    }
  }

  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};

  if (gives && mount?.give !== undefined) {
    bodies["frame"] = { solids: frameSolids };
    bodies["trunk"] = { solids: trunkSolids, sites: trunkSites };
    joints["trunkGive"] = {
      type: "slide",
      parent: "frame",
      child: "trunk",
      at: [0, shoulder, 0],
      turn: PART_FRAMES.Y_TO_NEG_Z,
      range: [0, mount.give],
    };
  } else {
    bodies["trunk"] = {
      solids: { ...frameSolids, ...trunkSolids },
      sites: trunkSites,
    };
  }

  const arms = [
    { name: "armLeft", site: "leftArm", fromX: root, toX: tip, y: shoulder },
    { name: "armRight", site: "rightArm", fromX: M.times(-1, root), toX: M.times(-1, tip), y: shoulder },
    { name: "armMiddle", site: "armMiddle", fromX: 0, toX: 0, y: middle },
  ] as const;

  for (const { name, site, fromX, toX, y } of arms) {
    const solid: IStandingBodies.Solid = {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      ...strutBetween([fromX, y, 0], [toX, y, reach], armRadius),
      drawing: dress(name),
    };
    const siteDecl: IStandingBodies.ISite = {
      at: [toX, M.plus(y, armRadius), reach],
      surface: { type: "rectangle", width: armWidth, depth: armWidth },
    };

    if (hasPlay && play !== undefined) {
      bodies[`${name}Swayed`] = {};
      bodies[name] = {
        solids: { [name]: solid },
        sites: { [site]: siteDecl },
      };
      joints[`${name}Sway`] = {
        type: "hinge",
        parent: "trunk",
        child: `${name}Swayed`,
        at: [fromX, y, 0],
        turn: PART_FRAMES.IDENTITY,
        range: [M.times(-1, play), play],
      };
      joints[`${name}Lift`] = {
        type: "hinge",
        parent: `${name}Swayed`,
        child: name,
        at: [fromX, y, 0],
        turn: PART_FRAMES.Y_TO_NEG_X,
        range: [M.times(-1, play), play],
      };
    } else {
      (bodies["trunk"]!.solids as Record<string, IStandingBodies.Solid>)[name] = solid;
      (bodies["trunk"]!.sites as Record<string, IStandingBodies.ISite>)[site] = siteDecl;
    }
  }

  return declareStandingBodies({
    base: gives ? "frame" : "trunk",
    bodies,
    joints,
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry(
          [
            ["leftArm", "rightArm"],
            ...(hasPlay
              ? ([
                  ["armLeftSway", "armRightSway"],
                  ["armLeftLift", "armRightLift"],
                ] as const)
              : []),
          ],
          hasPlay ? ["armLeftSway", "armRightSway", "armMiddleSway"] : [],
        ),
      ],
    },
  });
}
