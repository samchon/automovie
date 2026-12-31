import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/** Pair-specific composition ancestry for certifying carried loft faces. */
export interface ILoftPairContext {
  readonly lcaType: "union" | "difference";
  readonly pureUnionPath: boolean;
  readonly width: number;
  readonly minCell: number;
  readonly pairGap: number;
  readonly onePart: ILoftComposition.IPart;
  readonly otherPart: ILoftComposition.IPart;
  readonly firstTarget: ILoftComposition.IPart;
  readonly firstChildAtLca: number;
  readonly oneChildAtLca: number;
  readonly otherChildAtLca: number;
  readonly lca: ILoftComposition.IBlend;
  readonly pathOne: readonly ILoftPairContext.IPathStep[];
  readonly pathOther: readonly ILoftPairContext.IPathStep[];
  readonly otherAncestors: readonly ILoftPairContext.IAncestorScreen[];
  readonly peerLeaves: readonly ILoftPairContext.IPeerLeaf[];
  readonly joinedDominators: readonly ILoftPairContext.IPeerPart[];
  readonly maxUnionPull: number;
  readonly holdMinimaOf: (part: ILoftComposition.IPart) => Float64Array | null;
}

export namespace ILoftPairContext {
  export interface IWorldBox {
    readonly minX: number;
    readonly minY: number;
    readonly minZ: number;
    readonly maxX: number;
    readonly maxY: number;
    readonly maxZ: number;
  }

  export interface IPeerPart {
    readonly part: ILoftComposition.IPart;
    readonly box: IWorldBox;
  }

  export interface IPeerLeaf {
    readonly part: ILoftComposition.IPart;
    readonly box: IWorldBox;
    readonly maxJoinRadius: number;
    readonly childIndexAtLca: number;
    readonly dominatorNode: ILoftComposition.IBlend | null;
    readonly dominatorTarget: ILoftComposition.IPart | null;
    readonly dominatorChildIndex: number;
    readonly dominatorTargetChildIndex: number;
    readonly inDifference: boolean;
  }

  export interface IAncestorScreen {
    readonly radius: number;
    readonly screeners: readonly IPeerPart[];
  }

  export interface IPathStep {
    readonly node: ILoftComposition.IBlend;
    readonly childIndex: number;
  }
}
