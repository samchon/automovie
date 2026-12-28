import type { IPlaceRelation } from "./IPlaceRelation";

/** Whether one passes an opening between two rooms, and its width and height as it stands. */
export function relatePassage(path: readonly string[]): IPlaceRelation {
  return {
    name: `passage of ${path.join("/")}`,
    read: ({ compiler, environment }) => {
      if (environment === null) return null;
      const id: string = [environment.id, ...path].join("/");
      const link = compiler.environment
        .routeGraph(environment)
        .value?.links.find(({ connectorId }) => connectorId === id);
      const section = link?.sections[0];
      if (!section) return null;
      // A section without a surface is shut.
      const open: boolean = section.surfaceId !== null;
      return [
        { value: Number(open), power: 0 },
        { value: open ? section.width : 0, power: 1 },
        { value: open ? (section.height ?? 0) : 0, power: 1 },
      ];
    },
  };
}
