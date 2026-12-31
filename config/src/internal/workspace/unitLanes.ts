import type { IWorkspaceMember } from "./IWorkspaceMember";

/** The website runs separately. Every other workspace belongs to one unit lane. */
export function unitLanes(
  members: readonly Pick<IWorkspaceMember, "folder" | "name">[],
): Record<string, { folder: string; name: string }[]> {
  const lanes: Record<string, { folder: string; name: string }[]> = {};
  const assigned = new Set<string>();
  for (const [lane, names] of Object.entries({
    human: ["human"],
    archetypes: ["archetypes", "environments"],
    motions: ["motions"],
    compiler: ["compiler"],
    engine: ["geometry", "kinematics", "physics"],
  })) {
    lanes[lane] = names.map((id) => {
      const folder = "packages/" + id;
      assigned.add(folder);
      return { folder, name: "@automovie/" + id };
    });
  }
  lanes.rest = members.filter(({ folder }) => folder !== "website" && !assigned.has(folder))
    .map(({ folder }) => ({
      folder,
      name: folder === "packages/cli" ? "automovie" : "@automovie/" + folder.split("/").at(-1),
    }));
  return lanes;
}
