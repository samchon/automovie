export interface IMirrors {
  readonly owners: readonly IMirrorOwner[];
  readonly answers: readonly IMirrorAnswer[];
  readonly problems: readonly string[];
}

/** Classified findings of one independent reconciliation. */
