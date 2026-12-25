import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * Takes what a statement names from its resolved lists, one after the other.
 *
 * The lists stand in the order of the declared fields. An interval and a single moment
 * take two moments each, and a field that is not stated takes nothing. So whoever
 * walks the same fields in the same order meets each number where it belongs, and no name
 * is looked up again.
 */
export class StatementWalk {
  private readonly at = {
    frames: 0,
    bodies: 0,
    sets: 0,
    statements: 0,
    moments: 0,
    coordinates: 0,
  };

  public constructor(private readonly statement: IAutoMovieResolvedStatement) {}

  public frame(): IAutoMovieResolvedFrame {
    return this.statement.frames[this.at.frames++]!;
  }

  public body(): number {
    return this.statement.bodies[this.at.bodies++]!;
  }

  public set(): IAutoMovieResolvedSet {
    return this.statement.sets[this.at.sets++]!;
  }

  public named(): number {
    return this.statement.statements[this.at.statements++]!;
  }

  public moment(): number {
    return this.statement.moments[this.at.moments++]!;
  }

  public window(): void {
    this.at.moments += 2;
  }

  public coordinate(): IAutoMovieResolvedCoordinateUse {
    return this.statement.coordinates[this.at.coordinates++]!;
  }
}
