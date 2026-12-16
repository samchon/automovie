/** Two opaque layers mounted on one private, posed wearer. */
export interface IHumanUnderwearMount {
  /** Refit in model space and reveal both layers only after coverage succeeds. */
  update(): void;

  /** Detach and release the layers before disposing the wearer. */
  dispose(): void;
}
