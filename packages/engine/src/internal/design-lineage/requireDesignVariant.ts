import type {
  IAutoMovieDesignLineage,
  IAutoMovieDesignVariant,
} from "@automovie/interface";

export function requireDesignVariant(
  lineage: IAutoMovieDesignLineage,
  variant: string,
): IAutoMovieDesignVariant {
  const found: IAutoMovieDesignVariant | undefined = lineage.variants.find(
    (entry: IAutoMovieDesignVariant): boolean => entry.id === variant,
  );
  if (found === undefined)
    throw new Error(
      `design lineage "${lineage.id}" has no design variant "${variant}"`,
    );
  return found;
}
