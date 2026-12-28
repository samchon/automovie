import type { AutoMovieEvidenceProductionStage } from "./AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceCitation } from "./IAutoMovieEvidenceCitation";

/**
 * Describes one authored layer of a story: where its files lie and which
 * earlier layers they must cite.
 *
 * Any folder, depth, file numbering and number of layers is allowed. A
 * storyboard, a season bible or a screenplay with parts and episodes needs an
 * entry here and no change of this package.
 */
export interface IAutoMovieEvidenceLayer {
  /**
   * Names the layer in reports, in `cites` of other layers and in its
   * checklist files. One folder name, such as `treatments`.
   */
  name: string;

  /**
   * Folder of the layer from the production's folder. Defaults to
   * `docs/body/<name>`.
   */
  root?: string;

  /**
   * Patterns inside `root`, applied in order. `**` covers any depth, `*` and
   * `?` stay inside one name and a leading `!` leaves files out. Defaults to
   * every Markdown file except indexes.
   */
  files?: string[];

  /** Defaults to `"evidence"`, which checks the layer. */
  stage?: AutoMovieEvidenceProductionStage;

  /** Layers these files must cite. A layer without any is a source. */
  cites?: IAutoMovieEvidenceLayer.ICitation[];

  /**
   * Requires the layer's H2 sections to cite every section under
   * `docs/instructions`. `"every"` permits no exclusion. `"selected"` permits
   * one with a reason. Omission adds no such check.
   */
  instructions?: "every" | "selected";

  /**
   * Names of further checklist files the layer answers under
   * `principles` and `obligations` of the story contracts, without `.md`.
   *
   * A layer always answers `common`, its own name and, when it cites a layer,
   * `narratives`. Checklist files that do not exist ask nothing.
   */
  contracts?: string[];

  /**
   * An outline inside `root`, such as `outline/index.md`, whose entries must
   * match the layer's files one to one when both `principles/index.md` and
   * `obligations/index.md` are installed under the story contracts; without
   * that pair, an existing outline only requires each file to belong to one
   * outline H2 part. It is no unit of the layer, so leave it out of `files`.
   */
  outline?: string;

  /**
   * Whether composition claims (`development.composition`) realize this
   * layer's files and sections.
   *
   * At most one layer may set `realized` to `true`. When no layer sets
   * `realized` to `true`, a layer named `"screenplay"` acts as the realized
   * layer for backward compatibility unless it sets `realized: false`.
   */
  realized?: boolean;
}

/** Parts of a layer. */
export namespace IAutoMovieEvidenceLayer {
  /** A relation between two authored layers. */
  export interface ICitation extends IAutoMovieEvidenceCitation {
    /**
     * Whether whole files or their H2 sections carry the citation. Omission
     * defaults to `"file"` when `single` is `true`, and otherwise accepts a
     * citation under any heading of a file.
     */
    hosts?: "file" | "h2";
  }
}
