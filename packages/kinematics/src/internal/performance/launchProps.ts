import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

/** A throwing prefix needs entered grips and the carriers of referenced material. */
export function launchProps(
  actors: ReadonlySet<string>,
  targets: ReadonlySet<string>,
  read: (index: number) => {
    readonly id: string;
    readonly holder?: string;
    readonly value: IPerformanceSnapshot["props"][number];
  } | undefined,
): IPerformanceSnapshot["props"] {
  const names = new Set(targets);
  type Row = { source: NonNullable<ReturnType<typeof read>>; prop?: IPerformanceSnapshot["props"][number] };
  const rows = new Map<string, Row[]>();
  const order: Row[] = [];
  for (let i = 0;; i++) {
    const row = read(i);
    if (!row) break;
    if (row.holder !== undefined && actors.has(row.holder)) names.add(row.id);
    const group = rows.get(row.id) ?? [];
    const entry = { source: row };
    group.push(entry);
    rows.set(row.id, group);
    order.push(entry);
  }
  // A socket or mount can precede its carrier in declaration order. A
  // cyclic attachment terminates here and is diagnosed by initialCustody.
  for (const id of names) for (const row of rows.get(id) ?? []) {
    const prop = row.source.value;
    row.prop = prop;
    if (prop.mounted) names.add(prop.mounted.prop);
    if (prop.mate?.type === "socket") names.add(prop.mate.carrier);
    if (prop.soft?.type === "textile" && prop.soft.staff !== undefined)
      names.add(prop.soft.staff);
    if (prop.soft?.type === "cord") names.add(prop.soft.owner);
  }
  return order.flatMap((row) => row.prop ?? []);
}
