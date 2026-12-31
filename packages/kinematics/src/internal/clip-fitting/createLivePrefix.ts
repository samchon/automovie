/** A choice that remembers the one before it. */
interface INode<Node> {
  before: Node | null;
  heirs: number;
}

/** The choices of one second from which a present one descends. */
interface ILayer<Node> {
  readonly nodes: Set<Node>;
  prior: ILayer<Node> | null;
  next: ILayer<Node> | null;
}

/** The choices that are not yet decided, from the oldest second to the newest. */
interface ILivePrefix<Node> {
  /** Add all choices of the next second. What none of them comes from is given up. */
  append(nodes: readonly Node[]): void;

  /**
   * Add several seconds at once, of which only the last choices are given.
   *
   * @param count Number of seconds behind the newest one.
   */
  adopt(nodes: readonly Node[], count: number): void;

  /** Give up all choices of the newest second except one. */
  keep(node: Node): void;

  /** Take out the choices that all present ones have in common, in order. */
  release(): Generator<Node>;
}

/**
 * Follow which past choices the present ones still come from.
 *
 * Each choice counts its heirs. One without an heir goes with all that only it needed, so each is
 * added and given up once. As soon as the oldest second has one choice left, no present one can
 * change it any more. So the storage follows the seconds back to the last common choice.
 */
export function createLivePrefix<Node extends INode<Node>>(): ILivePrefix<Node> {
  let front: ILayer<Node> | null = null;
  let tail: ILayer<Node> | null = null;

  function giveUp(from: ILayer<Node>, given: readonly Node[]): void {
    let layer: ILayer<Node> | null = from;
    let dead: readonly Node[] = given;
    while (layer && dead.length) {
      const parents: Node[] = [];
      for (const node of dead) {
        layer.nodes.delete(node);
        if (node.before && --node.before.heirs === 0) parents.push(node.before);
      }
      dead = parents;
      layer = layer.prior;
    }
  }

  function append(nodes: readonly Node[]): void {
    for (const { before } of nodes) if (before) ++before.heirs;
    if (tail) giveUp(tail, Array.from(tail.nodes).filter(({ heirs }) => heirs === 0));
    const layer: ILayer<Node> = { nodes: new Set(nodes), prior: tail, next: null };
    if (tail) tail.next = layer;
    else front = layer;
    tail = layer;
  }

  return {
    append,
    adopt(nodes, count): void {
      const layers: (readonly Node[])[] = [nodes];
      while (layers.length < count)
        layers.push(Array.from(new Set(layers.at(-1)!.map(({ before }) => before!))));
      for (const layer of layers.reverse()) append(layer);
    },
    keep(node): void {
      if (tail) giveUp(tail, Array.from(tail.nodes).filter((one) => one !== node));
    },
    *release(): Generator<Node> {
      while (front?.nodes.size === 1) {
        const [node] = front.nodes;
        front = front.next;
        if (front) front.prior = null;
        else tail = null;
        // Its heirs go on from it alone, so what came before it can go.
        node!.before = null;
        yield node!;
      }
    },
  };
}
