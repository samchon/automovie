import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/** Read the external grip carried into a climb by the previous placed part. */
export function prepareBaseEntryGrip(
  { entry }: IAutoMovieMotionHumanActionContext,
): (
  side: AutoMovieHumanSide,
  accept: (hold: IAutoMovieMotionHumanContactWindowPropSupport) => boolean,
) => boolean {
  // Performance keeps grip custody separate from its bearing-support list.
  const windows = entry.from?.motion.contacts ?? [];
  const at = Math.max(0, Math.min(1, entry.from?.share ?? 0));
  // The last instant of a transfer belongs to the incoming zero-length grip.
  const terminalTransfer = at === 1 && windows.some(({ kind, start, end }) =>
    kind === "grip" && start === 1 && end === 1);
  const active = windows.filter(({ kind, start, end }) =>
    kind === "grip" && (terminalTransfer ? start === 1 : start <= at && (at < end || end === 1)));
  return (side, accept): boolean => {
    const part = `${side}Hand`;
    const held = entry.supports.find((contact) => contact.part === part);
    return (held !== undefined && matches(held)) || active.some(
      (contact) => contact.part === part && matches(contact),
    );

    function matches(
      { kind, support }: IAutoMovieMotionHumanEntryState.ISupport,
    ): boolean {
      return kind === "grip" && support.kind === "prop" && accept(support);
    }
  };
}
