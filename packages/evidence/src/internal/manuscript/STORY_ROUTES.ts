import type { IStoryDuty } from "./IStoryDuty";
import type { IStoryRouteLayer } from "./IStoryRouteLayer";
import { UNIT_FILES } from "./UNIT_FILES";

/**
 * The two named routes, as layers in the form a production can also write
 * itself. A route differs from another only in this table.
 */
export const STORY_ROUTES: Readonly<
  Record<"long" | "short", readonly IStoryRouteLayer[]>
> = {
  long: [
    {
      name: "settings",
      ...createCanon("settings"),
      instructions: "every",
      outline: "outline/index.md",
    },
    {
      name: "treatments",
      files: [...UNIT_FILES],
      hosts: ["**/*"],
      cites: [{ layer: "settings", hosts: "h2" }],
      duties: createNarrativeDuties("treatments"),
      instructions: "selected",
    },
    {
      name: "scripts",
      files: [...UNIT_FILES],
      hosts: ["**/*"],
      partitioned: true,
      cites: [
        { layer: "treatments", hosts: "file", units: "file", exclusion: false },
        { layer: "treatments", hosts: "h2", exclusion: false },
      ],
      duties: createNarrativeDuties("scripts"),
    },
    {
      name: "screenplay",
      files: [...UNIT_FILES],
      hosts: ["**/*"],
      partitioned: true,
      realized: true,
      cites: [
        // One scene file realizes one script scene. Its sections have no such
        // parent of their own.
        { layer: "scripts", hosts: "file", exclusion: false, single: true },
        { layer: "treatments", hosts: "file", units: "file", exclusion: false },
        { layer: "treatments", hosts: "h2", exclusion: false },
      ],
      duties: createScreenplayDuties(),
    },
  ],
  short: [
    { name: "brief", ...createCanon("brief") },
    {
      name: "screenplay",
      files: [...UNIT_FILES],
      hosts: ["**/*"],
      realized: true,
      cites: [{ layer: "brief", hosts: "h2" }],
      duties: createScreenplayDuties(),
      instructions: "every",
    },
  ],
};

/** A source layer: subject records in any folder, without their outline. */
function createCanon(
  name: string,
): Pick<IStoryRouteLayer, "files" | "hosts" | "cites" | "duties" | "abstract"> {
  const files: string[] = ["**/*.md", "!outline/**"];
  return {
    files,
    hosts: files,
    cites: [],
    duties: [
      ...duties("principles", ["common.md", `${name}.md`]),
      ...duties("obligations", ["common.md"]),
      ...duties("obligations", [`${name}.md`], true),
      ...duties("discovery", ["common.md", `${name}.md`]),
    ],
    abstract: ["world/**", "cinematography/**", "sound/**"],
  };
}

/** Checklists of a layer that inherits another. */
function createNarrativeDuties(name: string): IStoryDuty[] {
  return [
    ...duties("principles", ["common.md", "narratives.md", `${name}.md`]),
    ...duties("upstream", [`${name}.md`]),
    ...duties("obligations", ["common.md", "narratives.md"]),
    ...duties("obligations", [`${name}.md`], true),
    ...duties("discovery", ["common.md", "narratives.md", `${name}.md`]),
  ];
}

/** Checklists of the screenplay, which adds those for realized text. */
function createScreenplayDuties(): IStoryDuty[] {
  return [
    ...duties("principles", ["common.md", "narratives.md"]),
    ...duties("principles", ["realized.md"], true),
    ...duties("principles", ["screenplay.md"]),
    ...duties("upstream", ["screenplay.md"]),
    ...duties("obligations", ["common.md", "narratives.md"]),
    ...duties("obligations", ["realized.md"], true),
    ...duties("obligations", ["screenplay.md"]),
    ...duties("discovery", ["common.md", "narratives.md", "screenplay.md"]),
  ];
}

/** Name several files of one family. */
function duties(
  family: IStoryDuty["family"],
  files: readonly string[],
  optional: boolean = false,
): IStoryDuty[] {
  return files.map((file: string): IStoryDuty => ({ family, file, optional }));
}
