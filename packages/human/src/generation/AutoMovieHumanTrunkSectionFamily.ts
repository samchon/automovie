import { AutoMovieEngineViewSection } from "@automovie/engine";
import type {
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkViews,
  IAutoMovieViewSection,
} from "@automovie/interface";


/** Common world-Y section definitions, authored before the trunk and its differently oriented attached originals. */
export namespace AutoMovieHumanTrunkSectionFamily {
  /** Retain each original site, sharing only an exactly equal native box/fullness input from this caller's previous trial. */
  export function define(
    views: IAutoMovieHumanTrunkViews,
    previous?: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane>,
  ): ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane> {
    const planes: Map<string, IAutoMovieHumanTrunkSectionFamily.IPlane> =
      new Map();
    for (const site of views.sites) {
      if (planes.has(site.site))
        throw new Error(
          `Trunk section family repeats the named plane ${site.site}`,
        );
      planes.set(site.site, at(site, previous?.get(site.site)));
    }
    return planes;
  }

  /** A moved plane keeps its new frame; only identical local box/fullness data may share a scalar solve or its original failure. */
  export function at(
    site: IAutoMovieHumanTrunkViews.ISite,
    previous?: IAutoMovieHumanTrunkSectionFamily.IPlane,
  ): IAutoMovieHumanTrunkSectionFamily.IPlane {
    const fullness: IAutoMovieHumanTrunkViews.IFullness = site.fullness;
    const depth: number = (site.front - site.back) / 2;
    const box: IAutoMovieViewSection.IBox =
      site.sectionBox === undefined
        ? {
            extents: [depth, site.half, depth, site.half],
          }
        : { extents: [...site.sectionBox.extents] };
    const sameBox: boolean =
      previous !== undefined &&
      previous.site === site.site &&
      box.extents.every(
        (value: number, index: number): boolean =>
          value === previous.box.extents[index],
      );
    const equivalent: boolean =
      sameBox &&
      previous !== undefined &&
      (fullness.type === "shoulder"
        ? previous.fullness.type === "shoulder" &&
          fullness.shoulder === previous.fullness.shoulder
        : previous.fullness.type === "girth" &&
          fullness.girth === previous.fullness.girth);
    let prior: IAutoMovieHumanTrunkSectionFamily.IPlane | undefined = equivalent
      ? previous
      : undefined;
    const priorRange:
      | IAutoMovieHumanTrunkSectionFamily.IPlane["range"]
      | undefined = sameBox ? previous?.range : undefined;
    let reach: IAutoMovieViewSection.IRange | null | undefined;
    let resolved: IAutoMovieHumanTrunkSectionFamily.IFullness | undefined;
    return {
      site: site.site,
      y: site.y,
      origin: [
        site.sectionBox === undefined
          ? (site.front + site.back) / 2
          : site.back + box.extents[2],
        0,
      ],
      back: site.back,
      box,
      fullness,
      range:
        priorRange ??
        ((): IAutoMovieViewSection.IRange | null => {
          if (reach === undefined) reach = AutoMovieEngineViewSection.range(box);
          return reach;
        }),
      resolve(): IAutoMovieHumanTrunkSectionFamily.IFullness {
        if (resolved !== undefined) return resolved;
        if (prior !== undefined) {
          resolved = prior.resolve();
          prior = undefined;
          return resolved;
        }
        if (fullness.type === "shoulder")
          resolved = { fullness, diagnostics: [] };
        else {
          const solved: IAutoMovieViewSection.ISolved =
            AutoMovieEngineViewSection.solve(
              `view.trunk ${site.site}`,
              box,
              fullness.girth,
            );
          resolved = {
            fullness:
              solved.section === null
                ? null
                : { type: "shoulder", shoulder: solved.section.shoulders[0] },
            diagnostics: [
              ...solved.diagnostics,
              ...(solved.section === null
                ? [
                    {
                      producer: "view.trunk",
                      level: 2 as const,
                      contract: "fullness",
                      detail: `site ${site.site}: no section fits the tape ${fullness.girth} mm`,
                    },
                  ]
                : []),
            ],
          };
        }
        return resolved;
      },
      section(shoulder: number): IAutoMovieViewSection.ISection {
        return AutoMovieEngineViewSection.bare(box, [
          shoulder,
          shoulder,
          shoulder,
          shoulder,
        ]);
      },
    };
  }
}
