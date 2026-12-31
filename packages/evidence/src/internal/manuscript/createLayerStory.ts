import type { IAutoMovieEvidenceLayer } from "../../narrative/IAutoMovieEvidenceLayer";
import type { IContractLocation } from "../IContractLocation";
import { createDirectoryReader } from "../selection/createDirectoryReader";
import { BODY_ROOT } from "./BODY_ROOT";
import type { IStory } from "./IStory";
import type { IStoryDuty } from "./IStoryDuty";
import type { IStoryLayer } from "./IStoryLayer";
import { UNIT_FILES } from "./UNIT_FILES";
import { assertStage } from "./assertStage";
import { indexStory } from "./indexStory";

/**
 * Resolve the layers a production describes itself.
 *
 * @throws When two layers share a name, a name is no folder name, a stage is
 *   unknown, or a layer cites itself or one that is not listed.
 */
export function createLayerStory(
  contracts: IContractLocation,
  layers: readonly IAutoMovieEvidenceLayer[],
): IStory {
  const names: Set<string> = new Set();
  for (const { name, stage } of layers) {
    if (!/^[^\\/*?!#\s]+$/u.test(name) || /^\.+$/u.test(name))
      throw new Error(
        `A layer's name must be one folder name, received ${JSON.stringify(name)}.`,
      );
    if (names.has(name))
      throw new Error(`Two layers are named ${JSON.stringify(name)}.`);
    names.add(name);
    assertStage(name, stage ?? "evidence");
  }
  for (const layer of layers)
    for (const { layer: cited } of layer.cites ?? [])
      if (cited === layer.name || !names.has(cited))
        throw new Error(
          `The layer ${layer.name} cites ${JSON.stringify(cited)}, which is no other listed layer.`,
        );
  const realizedLayers: readonly IAutoMovieEvidenceLayer[] = layers.filter(
    (layer: IAutoMovieEvidenceLayer): boolean => layer.realized === true,
  );
  if (realizedLayers.length > 1)
    throw new Error(
      `At most one layer may be marked realized, received ${realizedLayers.map(({ name }: IAutoMovieEvidenceLayer): string => JSON.stringify(name)).join(", ")}.`,
    );
  const hasExplicitRealized: boolean = realizedLayers.length === 1;

  return indexStory({
    ...contracts,
    readDirectory: createDirectoryReader(),
    detached: false,
    layers: layers.map((layer: IAutoMovieEvidenceLayer): IStoryLayer => {
      const files: string[] = [...(layer.files ?? UNIT_FILES)];
      return {
        name: layer.name,
        root: normalizeLayerRoot(layer.name, layer.root),
        files,
        hosts: files,
        stage: layer.stage ?? "evidence",
        cites: structuredClone(layer.cites ?? []),
        duties: createDuties(layer),
        instructions: layer.instructions,
        outline: layer.outline,
        realized:
          layer.realized !== undefined
            ? layer.realized
            : !hasExplicitRealized && layer.name === "screenplay"
              ? true
              : undefined,
      };
    }),
  });
}

/** Normalize and validate one layer's folder from the production root. */
function normalizeLayerRoot(
  name: string,
  raw: string | undefined,
): string {
  if (raw === undefined) return `${BODY_ROOT}/${name}`;
  const value: string = raw.replaceAll("\\", "/");
  if (value.trim() === "")
    throw new Error(
      `The layer ${name} root must be a relative folder path, received ${JSON.stringify(raw)}.`,
    );
  if (value.startsWith("/") || /^[A-Za-z]:/u.test(value))
    throw new Error(
      `The layer ${name} root must stay inside the production folder, received ${JSON.stringify(raw)}.`,
    );
  let normalized: string = value;
  while (normalized.startsWith("./")) normalized = normalized.slice(2);
  normalized = normalized.replace(/\/+$/u, "");
  if (normalized === "" || normalized === ".") return "";
  const segments: string[] = normalized.split("/");
  if (
    segments.some(
      (segment: string): boolean =>
        segment === "" ||
        segment === "." ||
        segment === ".." ||
        /[*?!]/u.test(segment),
    )
  )
    throw new Error(
      `The layer ${name} root must be a relative folder path, received ${JSON.stringify(raw)}.`,
    );
  return normalized;
}

/** Checklists the layer answers when the production holds them. */
function createDuties(layer: IAutoMovieEvidenceLayer): IStoryDuty[] {
  const inherits: boolean = (layer.cites?.length ?? 0) > 0;
  const scoped: string[] = [
    "common",
    ...(inherits ? ["narratives"] : []),
    layer.name,
  ];
  const answered: string[] = [
    ...new Set([...scoped, ...(layer.contracts ?? [])]),
  ];
  const families: [IStoryDuty["family"], string[]][] = [
    ["principles", answered],
    ["upstream", inherits ? [layer.name] : []],
    ["obligations", answered],
    ["discovery", scoped],
  ];
  return families.flatMap(([family, files]): IStoryDuty[] =>
    files.map(
      (file: string): IStoryDuty => ({
        family,
        file: `${file}.md`,
        optional: true,
      }),
    ),
  );
}
