/** How the parts of a skin join: a part by name, a join or cut, or a node with its reflection. */
export type IHumanSkinNode = string | IHumanSkinNode.IBlend | IHumanSkinNode.IPair;

export namespace IHumanSkinNode {
  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the round transition in millimetres. Zero leaves an edge. */
    readonly radius: number;
    readonly children: readonly IHumanSkinNode[];
  }

  export interface IPair {
    readonly type: "pair";
    /** Width of the round transition between both sides. */
    readonly radius: number;
    readonly child: IHumanSkinNode;
  }
}
