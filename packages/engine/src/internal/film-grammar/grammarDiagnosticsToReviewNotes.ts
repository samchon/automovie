import type {
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarDiagnosticsToReviewNotes,
  IAutoMovieReviewNote,
} from "@automovie/interface";

export function grammarDiagnosticsToReviewNotes(
  props: IAutoMovieGrammarDiagnosticsToReviewNotes.IProps,
): IAutoMovieReviewNote[] {
  return props.diagnostics.map(
    (diagnostic: IAutoMovieGrammarDiagnostic): IAutoMovieReviewNote => ({
      beat: props.beat,
      tier: "visual",
      issue: `${diagnostic.code}: ${diagnostic.fact}; ${diagnostic.impact}`,
      suggestion: diagnostic.recovery,
    }),
  );
}
