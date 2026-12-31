import type { IArchetypeMigrationEntry } from "./internal/IArchetypeMigrationEntry";

/**
 * One executable independent migration fixture exercising a public archetype
 * producer directly without loading `AutoMovieArchetypeFamilies` or
 * `isArchetypeFamily`.
 */
export interface IArchetypeMigrationFixture {
  /** Stable fixture identifier. */
  readonly id: string;

  /** Source module path relative to `packages/archetypes/src/`. */
  readonly module: string;

  /** Public export name invoked by this fixture. */
  readonly exportName: string;

  /** Exported method name invoked by this fixture. */
  readonly method: string;

  /** Variant covered by this fixture. */
  readonly variant: string;

  /** Replacement campaign issue owning migration of this producer. */
  readonly owner: IArchetypeMigrationEntry["owner"];

  /** Destination symbol key in the target fixture set. */
  readonly target: string;

  /** Shared internal builder path when multiple public calls share one builder, or `null`. */
  readonly sharedBuilder: string | null;

  /** Invokes the public producer directly with independent fixture inputs. */
  readonly create: () => unknown;

  /** Expected affordance or structural keys declared by the produced declaration. */
  readonly expectedAffordances: readonly string[];

  /** Expected contact/site/port/band names separated from controls, when checked by role. */
  readonly expectedContacts?: readonly string[];

  /** Expected control/joint names separated from contacts, when checked by role. */
  readonly expectedControls?: readonly string[];

  /** Child assembly publishing the joints and channels, if the public part forwards them. */
  readonly controlOwner?: string;

  /** Controls supplied by rig channels rather than physical joints. */
  readonly channels?: readonly string[];

  /** Independent behavioral contract checked for this fixture. */
  readonly expectedBehavior: string;
}
