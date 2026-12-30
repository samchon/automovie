/** How the parts of a skin join: a part by name, a join or cut, or a node with its reflection. */
export type IHumanSkinNode = string | IHumanSkinNode.IBlend | IHumanSkinNode.IPair;

export namespace IHumanSkinNode {
  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the round transition. Zero leaves an edge. */
    readonly radius: number | IRadius;
    readonly children: readonly IHumanSkinNode[];
  }

  /**
   * A width that grows with the person: a share of the half breadth of the
   * smallest of the named parts. A bare number counts millimetres and serves the
   * mesher alone.
   */
  export interface IRadius {
    readonly share: number;
    readonly of: readonly string[];
    /** Limit the palm join by the free shaft gaps between the named fingers in order. */
    readonly fingerWebs?: true;
  }

  export interface IPair {
    readonly type: "pair";
    /** Width of the round transition between both sides. */
    readonly radius: number | IRadius;
    readonly child: IHumanSkinNode;
  }
}
