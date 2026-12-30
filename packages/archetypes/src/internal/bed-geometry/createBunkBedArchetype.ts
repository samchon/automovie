import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeBunkBed } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { BED_BUILD } from "./BED_BUILD";
import { BED_COLORS } from "./BED_COLORS";
import { BED_CORNERS } from "./BED_CORNERS";
import { BED_DRESS } from "./BED_DRESS";
import type { IBedInputs } from "./IBedInputs";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/**
 * A bunk bed with a guardrail along each long side of the upper bed. The `+X`
 * one ends at the stile of a ladder, whose rungs reach to the foot's post.
 */
export function createBunkBedArchetype(
  { detail, ...params }: AutoMovieArchetypeBunkBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBunkBed.Affordance,
  IBedInputs.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const overallWidth = { dimension: "overallWidth" } as const;
  const overallLength = { dimension: "overallLength" } as const;
  const gap = { dimension: "gap" } as const;
  const clearance = { dimension: "clearance" } as const;
  const mass = { dimension: "mass" } as const;
  const build: IBedInputs.IBunkBuild = {
    ...BED_BUILD.bunk,
    ...params.build,
  };
  const colors = { ...BED_COLORS.bunk, ...params.colors };
  const { post: POST, bar: BAR, base: BASE, rung: RUNG } = build;
  const barRadius = scaled<never>(0.5, BAR);
  const rungRadius = scaled<never>(0.5, RUNG);
  const postHalf = scaled<never>(0.5, POST);
  const rungLength = difference<never>(build.guardGap, postHalf);
  // Guard height must clear the thickest mattress the frame admits.
  const guard = {
    operator: "+",
    left: { operator: "+", left: clearance, right: gap },
    right: difference<never>(sum<never>(build.guardMattress, build.guardRise), barRadius),
  } as const;
  const rail = { operator: "-", left: overallLength, right: POST } as const;
  const guardrail = (
    part: string,
    head: string,
    foot: string,
    short: number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension> => ({
    id: part,
    shape: {
      type: "strut",
      radius: barRadius,
      from: { part: head, align: { y: "min" }, offset: { y: guard } },
      to: {
        part: foot,
        align: { y: "min" },
        offset: { y: guard, z: scaled<never>(-1, short) },
      },
    },
    color: colors.frame,
    surface: "wood",
  });

  // The ladder is flush with the posts' outer faces, clear of both bases.
  const stile = (
    y: IAutoMovieModelDeclaration.IBind<number, IBedInputs.Dimension>,
  ) => ({
    part: "post-1",
    align: { y: "min" } as const,
    offset: { x: difference<never>(postHalf, rungRadius), y, z: scaled<never>(-1, build.guardGap) },
  });
  const rungs: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, IBedInputs.Dimension> = {
    parts: ["rung"],
    sites: touching([
      {
        id: "rung",
        symmetry: "round",
        at: {
          part: "rung",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: RUNG,
        length: rungLength,
      },
    ]),
    at: stile(0),
    course: {
      type: "line",
      along: "y",
      align: "min",
      length: sum(clearance, gap),
      space: "around",
    },
    spacing: { most: build.rungSpacing },
  };

  return dressModel<AutoMovieArchetypeBunkBed.Affordance, IBedInputs.Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "bunk bed",
    draw: drawBed("bunk", params, seed),
    parts: [
      ...BED_CORNERS.map(
        (
          [k],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension> => ({
          id: `post-${k}`,
          shape: { type: "box", width: POST, height, depth: POST },
          color: colors.frame,
          surface: "wood",
        }),
      ),
      ...["lower", "upper"].flatMap((
        level,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension>[] => [
        {
          id: `base-${level}`,
          shape: { type: "box", width, height: BASE, depth: length },
          color: colors.frame,
          surface: "wood",
        },
        {
          id: `mattress-${level}`,
          shape: { type: "box", width, height: thickness, depth: length },
          color: colors.mattress,
          density: build.mattressDensity,
          ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
        },
      ]),
      guardrail("guard-left", "post-4", "post-2", 0),
      guardrail("guard-right", "post-3", "post-1", build.guardGap),
      {
        id: "ladder",
        shape: {
          type: "strut",
          radius: rungRadius,
          from: stile(0),
          to: stile(guard),
        },
        color: colors.frame,
        surface: "wood",
      },
      {
        id: "rung",
        shape: {
          type: "strut",
          radius: rungRadius,
          from: { part: null },
          to: { part: null, offset: { z: rungLength } },
        },
        color: colors.frame,
        surface: "wood",
      },
    ],
    repeats: [rungs],
    // The guard rails end in the middles of their posts, and the ladder holds its rungs.
    fits: [
      { parts: ["guard-left", "post-2", "post-4"], depth: postHalf },
      { parts: ["guard-right", "post-3"], depth: postHalf },
      { parts: ["guard-right", "ladder", "rung"], depth: larger(barRadius, rungRadius) },
    ],
    connections: [
      ...BED_CORNERS.map(
        (
          [k, sx, x, sz, z],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, IBedInputs.Dimension> => ({
          parent: {
            part: null,
            offset: {
              x: { operator: "*", left: scaled<never>(0.5, sx), right: overallWidth },
              z: { operator: "*", left: scaled<never>(0.5, sz), right: overallLength },
            },
          },
          child: { part: `post-${k}`, align: { x, y: "min", z } },
        }),
      ),
      {
        parent: { part: null, offset: { y: clearance } },
        child: { part: "base-lower", align: { y: "max" } },
      },
      {
        parent: { part: "base-lower", offset: { y: gap } },
        child: { part: "base-upper" },
      },
      ...["lower", "upper"].map(
        (
          level,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, IBedInputs.Dimension> => ({
          parent: { part: `base-${level}`, align: { y: "max" } },
          child: { part: `mattress-${level}`, align: { y: "min" } },
        }),
      ),
    ],
    sites: touching([
      {
        id: "guardGrip",
        symmetry: "round",
        at: {
          part: "guard-left",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: BAR,
        length: rail,
      },
      {
        id: "ladderGrip",
        symmetry: "round",
        at: {
          ...stile(scaled(0.5, guard)),
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: RUNG,
        length: guard,
      },
      {
        id: "upperTop",
        at: { part: "mattress-upper", align: { y: "max" } },
        width,
        depth: length,
      },
      ...declareBedSites("mattress-lower", width, length),
      ...declareLiftSites<IBedInputs.Dimension>({
        parts: {
          frontLeftGrip: "base-lower",
          frontRightGrip: "base-lower",
          rearLeftGrip: "base-lower",
          rearRightGrip: "base-lower",
        },
        along: "z",
        x: build.gripSide,
        z: build.gripEnd,
        aperture: BASE,
      }),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftSide", "rightSide"],
        ["frontLeftGrip", "frontRightGrip"],
        ["rearLeftGrip", "rearRightGrip"],
      ]),
    },
    physics: {
      mass,
      material: "composite",
      acoustic: "soft",
      rests: "wood",
    },
  }, detail, BED_DRESS.bunk);
}
