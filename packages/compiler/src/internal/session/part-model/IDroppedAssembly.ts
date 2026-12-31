/**
 * Choice-dropped identifiers of an assembly whose dependent entries should be pruned.
 *
 * Only names that were declared in the assembly (or an inactive variant) and omitted by a
 * draw choice or empty copy list belong here. Undeclared names remain untouched so downstream
 * assembly validation still reports genuine reference errors.
 */
export interface IDroppedAssembly {
  /** Child use names omitted by `when` or empty `copies`. */
  readonly uses: ReadonlySet<string>;

  /** Articulated join names omitted by `when`, inactive variants or absent uses. */
  readonly joints: ReadonlySet<string>;

  /** Public site names omitted by `when`, inactive variants or absent uses. */
  readonly sites: ReadonlySet<string>;

  /** Public control names omitted by `when`, inactive variants or absent uses. */
  readonly controls?: ReadonlySet<string>;

  /** Local rig channel ids omitted by inactive variants. */
  readonly channels: ReadonlySet<string>;

  /** Local rig share ids omitted by inactive variants. */
  readonly shares?: ReadonlySet<string>;

  /** Local rig end ids omitted by inactive variants. */
  readonly ends?: ReadonlySet<string>;

  /** Local rig loose ids omitted by inactive variants. */
  readonly loose?: ReadonlySet<string>;

  /** Local line names omitted by `when`, inactive variants or absent uses. */
  readonly lines: ReadonlySet<string>;

  /** Local light names omitted by `when`, inactive variants or absent uses. */
  readonly lights: ReadonlySet<string>;

  /** Child port names omitted by `when` on each direct child use. */
  readonly childPorts?: ReadonlyMap<string, ReadonlySet<string>>;

  /** Child site names omitted by `when` on each direct child use. */
  readonly childSites?: ReadonlyMap<string, ReadonlySet<string>>;

  /** Child control names omitted by `when` on each direct child use. */
  readonly childControls?: ReadonlyMap<string, ReadonlySet<string>>;

  /** Child boundary names omitted by `when` on each direct child use. */
  readonly childBoundaries?: ReadonlyMap<string, ReadonlySet<string>>;

  /** Child band names omitted by `when` on each direct child use. */
  readonly childBands?: ReadonlyMap<string, ReadonlySet<string>>;

  /** Per-copy child port names omitted by `when` (`useName -> copyKey -> droppedNames`). */
  readonly childCopyPorts?: ReadonlyMap<string, ReadonlyMap<string, ReadonlySet<string>>>;

  /** Per-copy child site names omitted by `when` (`useName -> copyKey -> droppedNames`). */
  readonly childCopySites?: ReadonlyMap<string, ReadonlyMap<string, ReadonlySet<string>>>;

  /** Per-copy child control names omitted by `when` (`useName -> copyKey -> droppedNames`). */
  readonly childCopyControls?: ReadonlyMap<string, ReadonlyMap<string, ReadonlySet<string>>>;

  /** Per-copy child boundary names omitted by `when` (`useName -> copyKey -> droppedNames`). */
  readonly childCopyBoundaries?: ReadonlyMap<string, ReadonlyMap<string, ReadonlySet<string>>>;

  /** Per-copy child band names omitted by `when` (`useName -> copyKey -> droppedNames`). */
  readonly childCopyBands?: ReadonlyMap<string, ReadonlyMap<string, ReadonlySet<string>>>;
}
