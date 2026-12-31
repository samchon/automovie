import type {
  AutoMovieGeometryHermitePatch,
  AutoMovieGeometrySubdivisionCage,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { IHumanStageWitnessSpec } from "../stage-witness/IHumanStageWitnessSpec";
import type { HumanJunctionBuildVariant } from "./HumanJunctionBuildVariant";
import type { HumanJunctionKind } from "./HumanJunctionKind";

/** Shared frozen-law fixture consumed identically by control, direct-patch and subdivision-cage evaluators. */
export interface IHumanJunctionFixture {
  readonly kind: HumanJunctionKind;
  readonly variant: HumanJunctionBuildVariant;
  readonly assembly: IHumanSkinNode;
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly directPatch: AutoMovieGeometryHermitePatch.IInput;
  /**
   * Explicit bounded implicit fallback contract when grazing contact, folded corners or
   * unsupported topology exceed the direct patch layout's certified support.
   * Bounding box (metres in skin frame) covers full cutter, fold and smoothing influence.
   */
  readonly fallbackTrigger?: {
    readonly reason: string;
    readonly mode: "whole-control" | "local-patch";
    readonly supportBoxM: readonly [
      minX: number,
      minY: number,
      minZ: number,
      maxX: number,
      maxY: number,
      maxZ: number,
    ];
  };
  readonly subdivisionCage: AutoMovieGeometrySubdivisionCage.IInput;
  readonly stageSpec: IHumanStageWitnessSpec;
  /** Independent on-surface physical probes evaluated against the generating law (in metres, skin frame). */
  readonly heldOutProbes: readonly {
    readonly point: AutoMovieVector3Tuple;
    readonly exactSignedDistance: (point: AutoMovieVector3Tuple) => number;
  }[];
  /**
   * Optional signed interior controls (e.g. limb centerlines) that must stay strictly inside
   * the solid with at least `minClearanceMm` to the nearest surface triangle.
   */
  readonly interiorControls?: readonly {
    readonly label: string;
    readonly point: AutoMovieVector3Tuple;
    readonly exactSignedDistance: (point: AutoMovieVector3Tuple) => number;
    readonly minClearanceMm: number;
  }[];
  /** Pairs of owner indices whose facing contact margins must stay attributed, uncrossed and separated. */
  readonly independentContactPairs?: readonly {
    readonly ownerA: number;
    readonly ownerB: number;
    readonly minGapMm: number;
    /** Dividing plane Z coordinate (metres): ownerA on Z < dividingPlaneZ, ownerB on Z > dividingPlaneZ. */
    readonly dividingPlaneZ: number;
    /** Distal X coordinate (metres) past the intentional web root where digits must stay fully separate. */
    readonly distalFromX: number;
    /** Expected Euler characteristic of the closed non-bridged solid (e.g. `2` for genus-0). */
    readonly expectedEuler: number;
  }[];
  /** Axis-aligned box (metres in skin frame) outside a local edit where zero drift is required. */
  readonly unchangedRegionBoxM?: readonly [
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ];
}
