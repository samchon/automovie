import { partitionMeshQueryHierarchy } from "../mesh-query-hierarchy/partitionMeshQueryHierarchy";

interface INode {
  readonly lowX: number;
  readonly lowY: number;
  readonly lowZ: number;
  readonly highX: number;
  readonly highY: number;
  readonly highZ: number;
  readonly radius: number;
  readonly growth: number;
  readonly left?: INode;
  readonly right?: INode;
  readonly members?: Int32Array;
}

/**
 * Find sources through an inclusive distance limit, visiting the nearer
 * subtree first. The projected endpoint is the rounded from + delta,
 * which need not equal the supplied endpoint. Every clamped interpolation
 * lies between these bounds by monotonicity of the multiply and add.
 * A joint subtree adds its smallest radius to the box distance times its
 * smallest growth, so no joint in it answers less.
 */
export function prepareHeatBounds(
  x: Float64Array,
  y: Float64Array,
  z: Float64Array,
  sources: { dx: Float64Array; dy: Float64Array; dz: Float64Array } |
    { radius: Float64Array; growth: Float64Array },
) {
  const tree = partitionMeshQueryHierarchy<INode>(
    x.length,
    (write) => {
      for (let i = 0; i < x.length; ++i) {
        const a = x[i]!, b = y[i]!, c = z[i]!;
        const p = "dx" in sources ? a + sources.dx[i]! : a;
        const q = "dy" in sources ? b + sources.dy[i]! : b;
        const r = "dz" in sources ? c + sources.dz[i]! : c;
        write(i, Math.min(a, p), Math.min(b, q), Math.min(c, r),
          Math.max(a, p), Math.max(b, q), Math.max(c, r),
          a / 2 + p / 2, b / 2 + q / 2, c / 2 + r / 2);
      }
    },
    (order, start, end, _bounds, lowX, lowY, lowZ, highX, highY, highZ) => {
      const members = order.slice(start, end);
      let radius = 0;
      let growth = 1;
      if ("radius" in sources) {
        growth = Infinity;
        radius = Infinity;
        for (const i of members) {
          radius = Math.min(radius, sources.radius[i]!);
          growth = Math.min(growth, sources.growth[i]!);
        }
      }
      return { lowX, lowY, lowZ, highX, highY, highZ, radius, growth, members };
    },
    (left, right, lowX, lowY, lowZ, highX, highY, highZ) => ({
      lowX, lowY, lowZ, highX, highY, highZ, left, right,
      radius: Math.min(left.radius, right.radius),
      growth: Math.min(left.growth, right.growth),
    }),
  );
  return (vx: number, vy: number, vz: number, limit: number, visit: (member: number) => number): void => {
    function distance(node: INode): number {
      const a = Math.max(0, node.lowX - vx, vx - node.highX);
      const b = Math.max(0, node.lowY - vy, vy - node.highY);
      const c = Math.max(0, node.lowZ - vz, vz - node.highZ);
      return node.radius + node.growth * Math.sqrt(a * a + b * b + c * c);
    }
    function walk(node: INode, lower: number): void {
      if (lower > limit) return;
      if (node.members) {
        for (const member of node.members) limit = visit(member);
        return;
      }
      const left = node.left!, right = node.right!;
      const a = distance(left), b = distance(right);
      if (a <= b) {
        walk(left, a);
        walk(right, b);
      } else {
        walk(right, b);
        walk(left, a);
      }
    }
    walk(tree, distance(tree));
  };
}
