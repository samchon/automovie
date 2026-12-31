import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import { hasStoryContract } from "../../contracts/hasStoryContract";
import { createSharedReference } from "../../contracts/references/createSharedReference";
import type { IStory } from "../../manuscript/IStory";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";
import { PACKAGE_DOCS_ROOT } from "../../manuscript/PACKAGE_DOCS_ROOT";
import { createDirectoryReader } from "../../selection/createDirectoryReader";
import { hasSelectedFile } from "../../selection/hasSelectedFile";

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
 * Review claims are active only while the layer's stage is `evidence`. Leave a
 * disabled layer's review files unread. A production without a review contract,
 * or whose reviewer has written neither current files nor a legacy round, has
 * no review claims for that layer.
 */
export function createReviewClaims(
  story: IStory,
  layer: IStoryLayer,
): IEvidenceClaim[] {
  if (layer.stage !== "evidence") return [];
  const principles: boolean = hasStoryContract(story, "principles/review.md");
  const obligations: boolean = hasStoryContract(story, "obligations/review.md");
  if (!principles && !obligations) return [];
  const base: string = `${PACKAGE_DOCS_ROOT}/review/draft/${layer.name}`;
  const selected: IReviewRoot | null = selectReviewRoot(
    path.join(story.location, base),
    layer.files,
  );
  if (selected === null) return [];
  const root: string = selected.root === "" ? base : `${base}/${selected.root}`;
  const lineage: IEvidenceMarkdownReference = {
    type: "markdown",
    root: layer.root === "" ? "." : layer.root,
    files: layer.files,
    symbol: "h2",
    noEvidenceExclude: true,
    uniqueEvidence: true,
    singleEvidencePerSymbol: true,
    requireReview: true,
  };
  return [
    {
      name: `${layer.name} construction review H2 units keep a current review of their body H2`,
      type: "markdown",
      root,
      files: [...selected.files, `!${VERDICT}`],
      symbol: "h2",
      reference: [
        lineage,
        ...(principles
          ? [
              createSharedReference({
                contracts: story,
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
            name: `${layer.name} construction verdict answers each review obligation once`,
            type: "markdown",
            root,
            files: [VERDICT],
            symbol: "file",
            reference: {
              ...createSharedReference({
                contracts: story,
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

/** The file that answers the review obligations of one layer. */
const VERDICT: string = "verdict/index.md";

/**
 * Selects current or legacy review hosts, or no review root.
 *
 * An empty relative root selects current files; a round name selects legacy.
 * Current host selectors exclude every observed numeric round subtree, which is
 * then never opened. Files outside the authored scope cannot start a current
 * review. Filesystem errors propagate instead of hiding unavailable review
 * input behind another population. A non-directory numeric round is rejected
 * when legacy selection is needed.
 */
function selectReviewRoot(
  directory: string,
  files: readonly string[],
): IReviewRoot | null {
  if (!fs.existsSync(directory)) return null;
  // A new review can be written while the manuscript stays the same.
  const readDirectory = createDirectoryReader();
  const rounds: IReviewRound[] = readDirectory(directory)
    .flatMap((entry: fs.Dirent): IReviewRound[] => {
      const digits: string | undefined = /^round-(\d+)$/u.exec(entry.name)?.[1];
      return digits === undefined
        ? []
        : [
            {
              name: entry.name,
              number: BigInt(digits),
              folder: entry.isDirectory(),
            },
          ];
    });
  const current: string[] = [
    ...files,
    ...rounds.map(({ name }: IReviewRound): string => `!${name}/**`),
  ];
  if (hasSelectedFile(directory, [...current, VERDICT], readDirectory))
    return { root: "", files: current };
  const invalid: IReviewRound | undefined = rounds.find(
    ({ folder }: IReviewRound): boolean => !folder,
  );
  if (invalid !== undefined)
    throw new Error(
      `Review round must be a directory: ${path.join(directory, invalid.name)}`,
    );
  // Equal numbers with different padding follow code-unit order on every filesystem.
  let latest: IReviewRound | undefined;
  for (const round of rounds)
    if (
      round.number > 0n &&
      (latest === undefined ||
        round.number > latest.number ||
        (round.number === latest.number && round.name < latest.name))
    )
      latest = round;
  return latest === undefined ? null : { root: latest.name, files: [...files] };
}

/** One numbered round of the older review layout. */
interface IReviewRound {
  name: string;
  number: bigint;
  folder: boolean;
}

/** Where a layer's reviews lie, inside its review folder. */
interface IReviewRoot {
  root: string;
  files: string[];
}
