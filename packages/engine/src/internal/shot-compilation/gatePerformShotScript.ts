import type {
  IAutoMovieEnginePerformShotGateContext,
  IAutoMovieScript,
} from "@automovie/interface";

/**
 * Refuse duplicate script beat ids and answer the beat the performance names,
 * the first declaration of its id.
 *
 * Each repeated id is one `type` violation at `$script.beats[<index>].id`
 * naming the index of its first declaration. The performance's beat is looked
 * up among first declarations only, so a duplicate never shadows it.
 * Parameter context: The shot's gate context: its collector and its performance.
 * Parameter script: The script whose beats the performance names.
 * Returns: The first beat declared with the performance's beat id, or undefined
 * when the script has none.
 */
export function gatePerformShotScript(
  context: IScriptGateContext,
  script: IScriptBeats,
): IAutoMovieScript["beats"][number] | undefined {
  script.beats.forEach(
    (beat: IAutoMovieScript["beats"][number], index: number): void => {
      const existing: number = script.beats.findIndex(
        (other: IAutoMovieScript["beats"][number]): boolean =>
          other.id === beat.id,
      );
      if (existing < index)
        context.out.push(
          "type",
          `$script.beats[${index}].id`,
          `script beat id "${beat.id}" is duplicated; first declared at $script.beats[${existing}].id`,
          beat.id,
        );
    },
  );
  return script.beats.find(
    (beat: IAutoMovieScript["beats"][number]): boolean =>
      beat.id === context.performance.beat,
  );
}

/**
 * The lookup reads the requested beat id and reports into the shot's collector.
 */
type IScriptGateContext = Pick<
  IAutoMovieEnginePerformShotGateContext,
  "out"
> & {
  performance: Pick<
    IAutoMovieEnginePerformShotGateContext["performance"],
    "beat"
  >;
};

/**
 * Authored beats are the only script fields used by this gate.
 */
type IScriptBeats = Pick<IAutoMovieScript, "beats">;
