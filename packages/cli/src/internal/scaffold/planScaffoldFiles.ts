import type { IScaffoldFile } from "./IScaffoldFile";
import type { ScaffoldLayer } from "./ScaffoldLayer";

/**
 * Plan every file the scaffold ships from the files Git tracks.
 *
 * A file named `$item` under `.agents/skills` stands for `item` at the same
 * place among the repository's skills, a page or a whole folder. Files are
 * listed in UTF-16 code-unit order, whatever the host's locale.
 *
 * @param scaffold Tracked files of `scaffold/`, relative to it, with forward
 *   slashes.
 * @param skills Tracked files of the repository's `.agents/skills/`, relative
 *   to it, with forward slashes.
 * @throws When a file belongs to no layer or a placeholder names no skill.
 */
export function planScaffoldFiles(
  scaffold: readonly string[],
  skills: readonly string[],
): Readonly<Record<ScaffoldLayer, readonly IScaffoldFile[]>> {
  const layers: Record<ScaffoldLayer, IScaffoldFile[]> = {
    instructions: [],
    production: [],
    workspace: [],
  };
  let byPrefix: Map<string, string[]> | undefined;
  function indexSkills(): Map<string, string[]> {
    if (byPrefix !== undefined) return byPrefix;
    byPrefix = new Map();
    const sorted: string[] = [...skills].sort(compareCodeUnits);
    for (const skill of sorted) {
      let end: number = skill.length;
      for (;;) {
        const prefix: string = skill.slice(0, end);
        const list: string[] | undefined = byPrefix.get(prefix);
        if (list === undefined) byPrefix.set(prefix, [skill]);
        else list.push(skill);
        const slash: number = skill.lastIndexOf("/", end - 1);
        if (slash === -1) break;
        end = slash;
      }
    }
    return byPrefix;
  }
  for (const file of [...scaffold].sort(compareCodeUnits)) {
    const [layer, ...rest]: string[] = file.split("/");
    if (!isLayer(layer!, layers))
      throw new Error(`scaffold/${file} belongs to no scaffold layer`);
    const relative: string = rest.join("/");
    const placeholder: RegExpExecArray | null = PLACEHOLDER.exec(relative);
    if (placeholder === null) {
      layers[layer].push({
        source: `scaffold/${file}`,
        // npm publishes no file named `.gitignore`.
        target: relative === "_gitignore" ? ".gitignore" : relative,
      });
      continue;
    }
    const item: string = `${placeholder[1]}${placeholder[2]}`;
    const items: readonly string[] | undefined = indexSkills().get(item);
    if (items === undefined)
      throw new Error(`scaffold/${file} names no repository skill`);
    for (const skill of items)
      layers[layer].push({
        source: `generated/skills/${skill}`,
        target: `.agents/skills/${skill}`,
      });
  }
  return layers;
}

/** Order two paths by their UTF-16 code units. */
function compareCodeUnits(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}

/** Whether a top folder of `scaffold/` is a layer. */
function isLayer(
  name: string,
  layers: Readonly<Record<ScaffoldLayer, unknown>>,
): name is ScaffoldLayer {
  return Object.hasOwn(layers, name);
}

/** A placeholder's folder below the skills and the item it stands for. */
const PLACEHOLDER: RegExp =
  /^\.agents\/skills\/((?:[^/]+\/)*)\$([a-zA-Z0-9_-][a-zA-Z0-9_.-]*)$/u;
