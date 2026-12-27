import type { ILoftNode } from "../loft-solid/ILoftNode";

/** The ordered operations and the charts required to read a net. Named places permit a different row count. */
export function loftNetLayout(tree: ILoftNode): readonly string[] {
  const layout: string[] = [];
  const visit = (node: ILoftNode): void => {
    if (node.type !== "part") {
      layout.push(`${node.type}(${node.children.length})`);
      node.children.forEach(visit);
      return;
    }
    const { rows, corners, turns, start, end, places } = node.sketch;
    const sides = node.places?.map(({ axes: [a, b, c] }) => Math.sign(
      a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]),
    ));
    layout.push(JSON.stringify([
      node.name, sides?.length ? sides : [1], Boolean(start && end), rows[0]?.length, places ? "places" : rows.length,
      corners ?? [], turns?.map(({ row, points, landmark }) => {
        const address = places?.[row] ?? row;
        return landmark === undefined ? [address, points] : [address, points, landmark];
      }) ?? [],
    ]));
  };
  visit(tree);
  return layout;
}
