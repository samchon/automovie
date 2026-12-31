import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerFamilies } from "../../session";
import { AutoMovieCompilerModule } from "./AutoMovieCompilerModule";
import { createSession } from "./createSession";

/**
 * Make the class of one family: an editable module whose other members are the operations
 * of the family.
 *
 * What the module lacks is asked of the family, so no operation is listed here and the
 * family is installed when its first operation is read.
 */
export function defineFamily<Name extends keyof IAutoMovieCompilerFamilies>(
  name: Name,
): new (
  props?: AutoMovieCompiler.IProps | AutoMovieCompiler,
) => AutoMovieCompilerModule & IAutoMovieCompilerFamilies[Name] {
  class Family extends AutoMovieCompilerModule {
    public constructor(
      props: AutoMovieCompiler.IProps | AutoMovieCompiler = {},
    ) {
      super(props, createSession);
    }

    public static read(module: Family, member: string | symbol): unknown {
      return member in module
        ? Reflect.get(module, member)
        : Reflect.get(module.services[name], member);
    }
  }
  return new Proxy(Family, {
    construct: (family, props, target): Family =>
      new Proxy(Reflect.construct(family, props, target) as Family, {
        get: Family.read,
      }),
  }) as unknown as new (
    props?: AutoMovieCompiler.IProps | AutoMovieCompiler,
  ) => AutoMovieCompilerModule & IAutoMovieCompilerFamilies[Name];
}
