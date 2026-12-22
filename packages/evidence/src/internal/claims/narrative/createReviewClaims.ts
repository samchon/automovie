import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import type { IProductionConfigProps } from "../../configuration/IProductionConfigProps";
import { hasStoryContract } from "../../contracts/hasStoryContract";
import { createLineageReference } from "../../contracts/references/createLineageReference";
import { createSharedReference } from "../../contracts/references/createSharedReference";
import type { AuthoredLayer } from "../../manuscript/AuthoredLayer";
import { BODY_ROOT } from "../../manuscript/BODY_ROOT";
import { PACKAGE_DOCS_ROOT } from "../../manuscript/PACKAGE_DOCS_ROOT";
import { constructionStage } from "../../manuscript/constructionStage";
import { createUnitFiles } from "../../manuscript/createUnitFiles";
import { prepareReviewSelection } from "./prepareReviewSelection";

/**
 * Creates the claims that record the evidence-stage reviews in the graph.
 *
 * A reviewer writes one review file per authored file and one review H2 per
 * authored H2, directly under `docs/review/draft/<layer>` in a tree that
 * mirrors the authored layer. A selected review file or `verdict/index.md`
 * starts this current population; missing counterparts never come from a legacy
 * round. Without current files, the highest numbered legacy round remains
 * supported. Each review H2 cites its authored H2 and keeps a current review of
 * it, so an authored change expires exactly the reviews it touched and the
 * graph shows which unit to read again. Each review H2 also answers the review
 * principles for itself. One verdict file per layer answers the review
 * obligations once, because they compare the whole population.
 *
 * No claim binds the review files to the authored files one to one, because the
 * H2 bijection already leaves no authored H2 without a review.
 *
 * Review claims are active only while the layer's construction stage is
 * `evidence`. Leave a disabled layer's review files unread. A package whose
 * installed contract predates the review family, or
 * whose reviewer has not yet written current files or a legacy round under
 * `docs/review/draft/<layer>`, has no review claims for that layer.
 */
export function createReviewClaims(
  props: IProductionConfigProps,
  layer: AuthoredLayer,
): IEvidenceClaim[] {
  if (constructionStage(props, layer) !== "evidence") return [];
  const principles: boolean = hasStoryContract(props, "principles/review.md");
  const obligations: boolean = hasStoryContract(props, "obligations/review.md");
  if (!principles && !obligations) return [];
  const files: string[] = createUnitFiles(layer, props.narrativeScope);
  const inside: string[] = files.map((file: string): string =>
    file.slice(layer.length + 1),
  );
  const base: string = `${PACKAGE_DOCS_ROOT}/review/draft/${layer}`;
  const selected: ICreateReviewClaimsSelected | null = selectReviewRoot(
    path.join(props.location, base),
    inside,
  );
  if (selected === null) return [];
  const root: string = selected.root === "" ? base : `${base}/${selected.root}`;
  const lineage: IEvidenceMarkdownReference = {
    ...(createLineageReference(
      files,
      "h2",
      true,
    ) as IEvidenceMarkdownReference),
    root: `${BODY_ROOT}/${layer}`,
    files: inside,
  };
  return [
    {
      name: `${layer} construction review H2 units keep a current review of their body H2`,
      type: "markdown",
      root,
      files: selected.files,
      symbol: "h2",
      reference: [
        lineage,
        ...(principles
          ? [
              createSharedReference({
                contracts: props,
                file: "principles/review.md",
                checklist: true,
                exclusion: false,
              }),
            ]
          : []),
      ],
    },
    ...(obligations
      ? [
          {
            name: `${layer} construction verdict answers each review obligation once`,
            type: "markdown",
            root,
            files: ["verdict/index.md"],
            symbol: "file",
            reference: {
              ...createSharedReference({
                contracts: props,
                file: "obligations/review.md",
                checklist: false,
                exclusion: false,
              }),
              uniqueEvidence: true,
            },
          } satisfies IEvidenceClaim,
        ]
      : []),
  ];
}

/**
 * Selects current or legacy review hosts, or no review root.
 *
 * An empty relative root selects current files; a round name selects legacy.
 * Current host selectors exclude every observed numeric round subtree. Files
 * outside the actual authored scope cannot start a current review. Traversal
 * stops at selector depth and never enters legacy round subtrees. Filesystem
 * errors and malformed round entries propagate instead of hiding unavailable
 * review input behind another population. A non-directory numeric round is
 * rejected when legacy selection is needed.
 */
function selectReviewRoot(
  directory: string,
  files: string[],
): ISelectReviewRootResult | null {
  if (!fs.existsSync(directory)) return null;
  const selectors: string[] = [...files, "verdict/index.md"];
  const select: ReturnType<typeof prepareReviewSelection> =
    prepareReviewSelection(selectors);
  const depth: number = Math.max(
    ...selectors.map((selector: string): number => selector.split("/").length),
  );
  const entries: fs.Dirent[] = fs.readdirSync(directory, {
    withFileTypes: true,
  });
  if (hasCurrentReview(directory, entries, select, depth, ""))
    return {
      root: "",
      files: [
        ...files,
        ...entries
          .filter((entry: fs.Dirent): boolean => /^round-\d+$/.test(entry.name))
          .map((entry: fs.Dirent): string => `!${entry.name}/**`),
      ],
    };
  let latest: string | null = null;
  let number: number = 0;
  for (const entry of entries) {
    const match: RegExpMatchArray | null = /^round-(\d+)$/.exec(entry.name);
    if (match === null) continue;
    if (!entry.isDirectory())
      throw new Error(
        `Review round must be a directory: ${path.join(directory, entry.name)}`,
      );
    if (Number(match[1]) > number) {
      number = Number(match[1]);
      latest = entry.name;
    }
  }
  return latest === null ? null : { root: latest, files };
}

/**
 * Tests actual file membership within the selector's remaining path depth.
 */
function hasCurrentReview(
  directory: string,
  entries: fs.Dirent[],
  select: ReturnType<typeof prepareReviewSelection>,
  depth: number,
  prefix: string,
): boolean {
  for (const entry of entries) {
    if (prefix === "" && /^round-\d+$/.test(entry.name)) continue;
    const relative: string = `${prefix}${entry.name}`;
    const { selected, descendant } = select(relative);
    if (!selected && (depth <= 1 || !descendant)) continue;
    const status: fs.Dirent | fs.Stats = entry.isSymbolicLink()
      ? fs.statSync(path.join(directory, entry.name))
      : entry;
    if (status.isFile() && selected) return true;
    if (
      status.isDirectory() &&
      depth > 1 &&
      descendant &&
      hasCurrentReview(
        path.join(directory, entry.name),
        fs.readdirSync(path.join(directory, entry.name), {
          withFileTypes: true,
        }),
        select,
        depth - 1,
        `${relative}/`,
      )
    )
      return true;
  }
  return false;
}

interface ICreateReviewClaimsSelected {
  root: string;
  files: string[];
}

interface ISelectReviewRootResult {
  root: string;
  files: string[];
}
